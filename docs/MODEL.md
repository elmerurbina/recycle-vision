# Model

**Status: trained on 2026-12-18, below the SRS targets.** YOLO11n, 512 px, 100 epochs, 10.6 MB as ONNX. ONNX and PyTorch outputs differ by less than 0.00001.

| Test photos | Precision | Recall | mAP50 |
|---|---|---|---|
| SRS target | 85 % | 80 % | |
| All (1105) | 68.8 % | 56.7 % | 61.5 % |
| Catalogue and web photos (947) | 66.8 % | 55.7 % | 59.7 % |
| Phone photos, Bower (158) | 69.2 % | 62.8 % | 70.5 % |

These are the installed model's scores on the first test split, which had a flaw that made metal look worse than it is. See "Balanced split" for the corrected measurement.

By material, on all test photos:

| Label | Precision | Recall |
|---|---|---|
| glass | 81.0 % | 70.1 % |
| biodegradable | 82.0 % | 56.6 % |
| cardboard | 70.7 % | 54.5 % |
| paper | 72.5 % | 49.7 % |
| plastic | 70.4 % | 49.8 % |
| metal | 36.1 % | 59.6 % |

Full numbers: `ml/reports/evaluation.json`.

## Confidence bands

How often a detection was right on the test photos, with the same score limit and overlap filter as the app:

| Confidence | Right | What the app does |
|---|---|---|
| 0.85 and up | 97.7 % | shows the result |
| 0.70 to 0.85 | 89.7 % | asks the user to confirm |
| 0.60 to 0.70 | 77.9 % | asks the user to confirm |
| 0.25 to 0.60 | 44 to 72 % | asks for another photo or a manual choice |

On phone photos, high confidence is less reliable: above 0.85, 114 of 131 answers were right (87 %, validation and test photos together).

The SRS limits (0.85 and 0.60) stay as they are in `src/config/detection.ts`.

## Limits

- The phone photos contain no biodegradable objects, so that label is unmeasured in real use.
- The phone test photos have only 14 metal and 8 paper objects. Those scores are indicative.
- Metal precision is 36 % above, but about 71 % with a balanced split. On phone photos only 39 % of the "metal" answers are right.
- Validation scores stopped improving around epoch 70, so more epochs alone will not reach the targets. A larger model gained little (see below). More labelled phone photos, with metal, paper and food waste first, are the next thing to try.

The model reports six labels. The user picks the exact object, such as "glass jar", because the datasets do not label it consistently.

## Why metal scores so low

Checked on 2026-12-19 with YOLO11n and the app's score limit and overlap filter.

**The first test split had no photos from the catalogue's "metal" series.** `ml/prepare_data.py` assigned blocks of 25 photos by hash, without balancing the series. All 51 metal blocks fell in train (48) or validation (3). Most metal left in those test photos was small lids on glass jars (median 0.7 % of the photo, against 4.9 % in train).

| Photos | "Metal" answers | Right |
|---|---|---|
| Validation, metal series | 144 | 85 % |
| Validation, all | 279 | 62 % |
| Test, all | 158 | 35 % |
| Phone photos, validation and test | 61 | 39 % |

The 85 % is optimistic, because nearly every object in those photos is metal.

**The model also over-uses "metal".** Of the 102 wrong answers on the test photos, 47 are on spots with no matching label, 18 on paper, 18 on plastic, 12 on glass, 5 on cardboard and 2 on metal with a poorly placed box. By eye, many are corks, bottle necks and the bases of glasses. A likely reason: 23 % of the catalogue's metal training labels (1262 of 5439) are in the glass series, and in a sample of 50 nearly all were lids and caps. On phone photos it also confuses printed plastic packaging with cans.

**The labels are not the main problem.** In 150 random metal training labels, most look right; a few caps are doubtful.

**High confidence is less reliable for metal.** Above 0.85, where the app shows the answer without asking, 94 of 110 metal answers were right (85 %), and 15 of 22 on phone photos. For all materials together it is 97.7 % on the test photos.

The split is now fixed (next section). What remains is to add phone photos of cans, and of printed plastic, corks and paper cups as counterexamples.

## Balanced split

`prepare_data.py` now splits each catalogue series separately, about 10 % validation and 10 % test, and stops if a series is missing from a split. The metal series went from 0 to 132 test photos. The phone photos kept their split. YOLO11n was trained again on 2026-12-19 (100 epochs, same settings, run `waste-v2`).

| New test photos, run `waste-v2` | Precision | Recall | mAP50 |
|---|---|---|---|
| All (1237) | 74.1 % | 55.9 % | 64.6 % |
| Catalogue and web photos (1079) | 74.3 % | 55.6 % | 64.5 % |
| Phone photos, Bower (158) | 63.9 % | 62.4 % | 65.6 % |
| Metal, all photos | 70.7 % | 73.8 % | 77.3 % |
| Metal, phone photos (14 objects) | 48.0 % | 72.6 % | 66.7 % |

The higher totals come from different test photos, not from a better model. On the 821 photos that neither model trained on, the two are level:

| | Installed | `waste-v2` |
|---|---|---|
| Precision | 66.8 % | 64.2 % |
| Recall | 55.3 % | 57.4 % |
| mAP50 | 61.9 % | 61.3 % |
| mAP50-95 | 40.7 % | 40.7 % |
| "Metal" answers that were right | 69 of 142 | 67 of 126 |
| Right above 0.85 confidence, phone photos | 114 of 131 | 100 of 119 |

So the installed model stays. Use `waste-v2` as the baseline for the next training, because it uses the balanced split. Do not measure the installed model (run `waste`) on the new test photos: it trained on some of them. The first split is listed in `ml/reports/split-v1.txt`.

Full numbers: `ml/reports/waste-v2.json`.

## YOLO11s, tried and not installed

Trained on 2026-12-19 with the same data (first split) and settings as the installed model, except batch 16 instead of 32. It stopped by itself at epoch 77; the best epoch was 62.

| | YOLO11n (installed) | YOLO11s |
|---|---|---|
| Validation precision | 70.7 % | 70.8 % |
| Validation recall | 56.1 % | 57.3 % |
| Validation mAP50 | 62.8 % | 64.5 % |
| ONNX size | 10.6 MB | 37.9 MB |
| Time per image, PC processor, 4 threads | 38 ms | 108 ms |

The choice was made on the validation photos. One more point of recall does not justify a model 3.6 times larger and 2.9 times slower, which could also miss the 1 s limit on modest phones. On the test photos the difference is similar: precision 68.4 % and recall 58.4 %. Neither model has been timed on a physical phone.

Full numbers: `ml/reports/waste.json` and `ml/reports/waste-s.json`.

## Retrain

Run from the project folder, one at a time, with no Android build running (16 GB of RAM is not enough for both):

1. `ml/.venv/Scripts/python ml/prepare_data.py` merges the two datasets and makes new splits. Check the printed tables: every class needs boxes, and every series photos, in train, val and test.
2. `ml/.venv/Scripts/python ml/train.py --name <name>` fine-tunes YOLO11n (about 2 hours on an RTX 5070 laptop). Use a new name each time, or the earlier run is overwritten. Continue an interrupted run with the same name and `--resume`. For the larger model: `--model yolo11s --name waste-s --batch 16`.
3. `ml/.venv/Scripts/python ml/export_model.py --name <name>` exports to ONNX, compares it with PyTorch and writes the scores to `ml/reports/<name>.json`. Choose by the `validation` scores, then repeat with `--install` to put the model in `assets/model/`. Set `YOLO_AUTOINSTALL=false` to stop Ultralytics from installing packages.

If `ml/.venv` is incomplete, install `torch torchvision` from https://download.pytorch.org/whl/cu128, then `ultralytics onnx onnxslim onnxruntime pyarrow pandas`.
