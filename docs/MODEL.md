# Model

**Trained on 2026-12-25. It names 24 exact items, and is still below the SRS targets.** YOLO11n, 512 px, 60 epochs, 10.63 MB as ONNX. ONNX and PyTorch outputs differ by less than 0.00001.

## What a user sees

How often the first answer for a photo is right, on test photos the model never trained on:

| Photos | Number | Exact item | Material |
|---|---|---|---|
| All | 1948 | 77 % | 84 % |
| TACO, litter outdoors | 150 | 27 % | 45 % |
| BD-DecomWaste, litter on the ground | 235 | 82 % | 88 % |
| Bower, phone photos | 158 | 69 % | 84 % |
| Open Images, everyday photos | 259 | 79 % | 88 % |
| RealWaste, dirty items from a landfill | 455 | 76 % | 82 % |
| Garbage Classification 3, catalogue and web | 691 | 88 % | 92 % |

When the best item is below 0.5 but its material is clear, the app names the material ("Plastic item"). That counts as a wrong exact item here, unless the label is also general.

| Confidence | Answers | Exact item right | Material right | What the app does |
|---|---|---|---|---|
| 0.85 and up | 1105 | 98 % | 99 % | shows the result |
| 0.70 to 0.85 | 717 | 84 % | 88 % | asks the user to confirm |
| 0.60 to 0.70 | 292 | 69 % | 75 % | asks the user to confirm |
| 0.25 to 0.60 | 883 | 31 % | 53 % | asks for another photo or a manual choice |

The limits (0.85, 0.60 and 0.5) are in `src/config/detection.ts`. The first two come from the SRS and still fit; 0.5 was chosen on the validation photos.

## Against the model it replaced

The first answer's material on validation photos neither trained on. The old model only knew materials; the higher of its two training runs is shown.

| Photos | Old | New |
|---|---|---|
| RealWaste | 43 % | 78 % |
| BD-DecomWaste | 38 % | 75 % |
| TACO | 16 % | 53 % |
| Bower | 73 % | 79 % |

## Detection scores

These count every item in every photo, averaged over the 24 items:

| Test photos | Precision | Recall | mAP50 |
|---|---|---|---|
| SRS target | 85 % | 80 % | |
| All | 71.4 % | 61.3 % | 66.1 % |
| TACO, litter outdoors | 35.7 % | 21.1 % | 17.2 % |
| BD-DecomWaste, litter on the ground | 70.6 % | 78.5 % | 79.3 % |
| Bower, phone photos | 57.2 % | 56.9 % | 58.4 % |
| Open Images, everyday photos | 83.6 % | 73.2 % | 81.7 % |
| RealWaste, dirty items from a landfill | 79.3 % | 82.0 % | 87.5 % |
| Garbage Classification 3, catalogue and web | 81.8 % | 68.4 % | 77.8 % |

By item, best first:

| Label | Precision | Recall |
|---|---|---|
| battery | 84 % | 94 % |
| metal_container | 67 % | 90 % |
| aluminum_can | 85 % | 82 % |
| glass_bottle | 86 % | 82 % |
| blister_pack | 93 % | 69 % |
| glass_jar | 79 % | 77 % |
| organic_item | 85 % | 72 % |
| textile | 80 % | 81 % |
| plastic_bottle | 83 % | 68 % |
| plastic_container | 82 % | 74 % |
| aerosol | 73 % | 76 % |
| cardboard | 80 % | 69 % |
| paper_item | 82 % | 59 % |
| metal_item | 71 % | 65 % |
| glass_item | 79 % | 52 % |
| drink_carton | 74 % | 58 % |
| plastic_lid | 71 % | 55 % |
| newspaper | 70 % | 40 % |
| plastic_bag | 71 % | 39 % |
| metal_lid | 52 % | 49 % |
| plastic_cup | 48 % | 52 % |
| foam | 72 % | 25 % |
| paper_cup | 14 % | 40 % |
| plastic_item | 31 % | 6 % |

Full numbers: `ml/reports/evaluation.json`.

## Limits

- **Litter outdoors is hard.** Items are small, torn and far away.
- **Weak items:** paper cups, foam, general plastic pieces, metal lids and plastic cups. Some have very few test photos (paper cup 5, aerosol 17, plastic cup 21), so those scores are indicative.
- **Some labels are machine-made.** RealWaste and Garbage Classification 3 only give the material. About 2,100 RealWaste photos were labelled by eye. A classifier named the rest, and photos it was unsure about were left out. On cut-outs checked by eye that it had not seen, 144 of 153 of its answers were right (94 %; glass, metal and plastic only). So scores on those photos and on part of Open Images may be a little optimistic, also because the unclear photos are missing.
- **Food waste** is one label. The user picks the exact kind.
- The model has not been timed on a physical phone. On a PC processor it takes 38 ms per image.

A larger model (YOLO11s, 38 MB, about 3 times slower) was started with the same data and stopped after a few epochs, so it is not compared here.

## Retrain

Run from the project folder, one at a time, with no Android build running (16 GB of RAM is not enough for both). Set `YOLO_AUTOINSTALL=false` to stop Ultralytics from installing packages.

1. Put the raw datasets in `ml/data/raw`. `ml/fetch_openimages.py` fetches the Open Images selection.
2. `ml/.venv/Scripts/python ml/prepare_data.py --teacher` builds the photos whose exact item is known. Then `ml/train.py --data teacher --name teacher` trains on them.
3. `ml/pseudo_label.py` names the items in the photos that only give the material. Look at samples with `ml/sheet.py` before going on.
4. `ml/prepare_data.py` merges everything. Check the printed tables: every item needs boxes in train, val and test.
5. `ml/train.py --name <name> --epochs 60 --batch 48` fine-tunes YOLO11n (about 2 hours 20 minutes on an RTX 5070 laptop). Use a new name each time. Continue an interrupted run with the same name and `--resume`. For the larger model: `--model yolo11s --batch 24`.
6. `ml/evaluate.py <name> <other name>` compares models on the validation photos. Choose with these, not with the test scores.
7. `ml/export_model.py --name <name> --install` exports to ONNX, compares it with PyTorch, writes the scores to `ml/reports/` and puts the model in `assets/model/`.

If `ml/.venv` is incomplete, install `torch torchvision` from https://download.pytorch.org/whl/cu128, then `ultralytics onnx onnxslim onnxruntime pyarrow pandas`.
