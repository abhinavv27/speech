from __future__ import annotations

import argparse
import json
import random
import time
from collections import Counter
from pathlib import Path

import numpy as np
import torch
from torch import nn
from torch.utils.data import DataLoader, TensorDataset


class SignSequenceModel(nn.Module):
    def __init__(self, classes: int):
        super().__init__()
        self.encoder = nn.LSTM(input_size=126, hidden_size=96, num_layers=2, batch_first=True, dropout=0.15)
        self.head = nn.Sequential(nn.Linear(96, 64), nn.ReLU(), nn.Dropout(0.2), nn.Linear(64, classes))

    def forward(self, x):
        _, (hidden, _) = self.encoder(x)
        return self.head(hidden[-1])


def sequence_features(frames: list[dict], length: int = 32) -> np.ndarray:
    if not frames:
        raise ValueError("empty landmark sequence")
    indexes = np.linspace(0, len(frames) - 1, length).round().astype(int)
    output = np.zeros((length, 126), dtype=np.float32)
    for t, index in enumerate(indexes):
        hands = frames[index].get("hands", [])[:2]
        values = []
        for hand in hands:
            points = np.asarray(hand, dtype=np.float32)[:21, :3]
            if points.shape != (21, 3):
                raise ValueError("expected 21 three-dimensional landmarks per hand")
            # Translate each hand to its wrist origin to reduce camera-position sensitivity.
            points = points - points[0]
            values.extend(points.flatten().tolist())
        output[t, :min(126, len(values))] = values[:126]
    return output


def main() -> None:
    parser = argparse.ArgumentParser(description="Experimental signer-independent ISL landmark sequence training")
    parser.add_argument("samples", type=Path, help="Directory of consented landmark JSON exports")
    parser.add_argument("--output", type=Path, default=Path("private-eval/isl-sequence-model.pt"))
    parser.add_argument("--epochs", type=int, default=80)
    parser.add_argument("--seed", type=int, default=23)
    parser.add_argument("--abstain-threshold", type=float, default=0.70)
    args = parser.parse_args()
    random.seed(args.seed); np.random.seed(args.seed); torch.manual_seed(args.seed)
    records = []
    for path in args.samples.glob("*.json"):
        item = json.loads(path.read_text(encoding="utf-8"))
        if item.get("schema") != "aster-landmark-sequence-v1" or item.get("consent_confirmed") is not True:
            raise SystemExit(f"Refusing non-consented or unknown sample: {path.name}")
        if not item.get("signer_id") or not item.get("label"):
            raise SystemExit(f"Sample needs signer pseudonym and label: {path.name}")
        records.append((path.name, item["signer_id"], item["label"], sequence_features(item["frames"])))
    if len(records) < 6:
        raise SystemExit("Need at least six consented sequences; realistic evaluation needs substantially more signers and repetitions per class.")
    labels = sorted({record[2] for record in records}); signers = sorted({record[1] for record in records})
    if len(signers) < 3 or len(labels) < 2:
        raise SystemExit("Need at least three distinct signers and two classes for a signer-independent holdout.")
    rng = random.Random(args.seed); rng.shuffle(signers)
    test_signers = set(signers[:max(1, round(len(signers) * 0.25))])
    train = [row for row in records if row[1] not in test_signers]
    test = [row for row in records if row[1] in test_signers]
    train_labels = {row[2] for row in train}; test_labels = {row[2] for row in test}
    if train_labels != set(labels) or test_labels != set(labels):
        raise SystemExit("Signer holdout lacks one or more classes on train/test. Collect examples of each class from more signers; do not use random frame splits.")
    x_train = torch.tensor(np.stack([r[3] for r in train])); y_train = torch.tensor([labels.index(r[2]) for r in train])
    x_test = torch.tensor(np.stack([r[3] for r in test])); y_test = torch.tensor([labels.index(r[2]) for r in test])
    loader = DataLoader(TensorDataset(x_train, y_train), batch_size=min(16, len(train)), shuffle=True)
    model = SignSequenceModel(len(labels)); optimizer = torch.optim.AdamW(model.parameters(), lr=0.001, weight_decay=0.01); loss_fn = nn.CrossEntropyLoss()
    for _ in range(args.epochs):
        model.train()
        for features, target in loader:
            optimizer.zero_grad(); loss = loss_fn(model(features), target); loss.backward(); optimizer.step()
    model.eval()
    prediction_rows = []
    with torch.no_grad():
        for sample in x_test:
            started = time.perf_counter()
            logits = model(sample.unsqueeze(0))
            prediction_rows.append((torch.softmax(logits, dim=1)[0].numpy(), (time.perf_counter() - started) * 1000))
    probabilities = np.stack([row[0] for row in prediction_rows])
    inference_latency_ms = [row[1] for row in prediction_rows]
    predictions = probabilities.argmax(axis=1); confidence = probabilities.max(axis=1)
    top_k = min(5, len(labels))
    top_k_predictions = np.argsort(probabilities, axis=1)[:, -top_k:]
    accepted = confidence >= args.abstain_threshold
    confusion = {label: {predicted: 0 for predicted in labels} for label in labels}
    for truth, pred in zip(y_test.numpy(), predictions): confusion[labels[int(truth)]][labels[int(pred)]] += 1
    accuracy = float((predictions == y_test.numpy()).mean())
    top_k_accuracy = float(np.asarray([truth in guesses for truth, guesses in zip(y_test.numpy(), top_k_predictions)]).mean())
    class_metrics = {}
    for class_index, label in enumerate(labels):
        true_positive = int(((y_test.numpy() == class_index) & (predictions == class_index)).sum())
        false_positive = int(((y_test.numpy() != class_index) & (predictions == class_index)).sum())
        false_negative = int(((y_test.numpy() == class_index) & (predictions != class_index)).sum())
        precision = true_positive / max(1, true_positive + false_positive)
        recall = true_positive / max(1, true_positive + false_negative)
        class_metrics[label] = {"precision": precision, "recall": recall, "f1": 2 * precision * recall / max(1e-12, precision + recall), "support": int((y_test.numpy() == class_index).sum())}
    accepted_accuracy = float((predictions[accepted] == y_test.numpy()[accepted]).mean()) if accepted.any() else None
    report = {"experiment_only": True, "seed": args.seed, "held_out_signers": sorted(test_signers), "signer_count": len(signers), "train_samples": len(train), "test_samples": len(test), "labels": labels, "top1_accuracy_on_held_out_signers": accuracy, f"top{top_k}_accuracy_on_held_out_signers": top_k_accuracy, "per_class_metrics": class_metrics, "inference_latency_mean_ms_cpu": float(np.mean(inference_latency_ms)), "inference_latency_p95_ms_cpu": float(np.percentile(inference_latency_ms, 95)), "abstain_threshold": args.abstain_threshold, "coverage": float(accepted.mean()), "accuracy_when_not_abstaining": accepted_accuracy, "confusion_matrix": confusion, "warning": "Small convenience datasets do not support product accuracy claims; obtain Deaf ISL signer review and a larger untouched test set."}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    torch.save({"state_dict": model.state_dict(), "labels": labels, "sequence_length": 32, "feature_schema": "wrist-relative-21x3x2"}, args.output)
    args.output.with_suffix(".report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
