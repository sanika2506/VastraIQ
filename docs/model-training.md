# Fabric classification pilot

The experiment tests **denim versus wool only**. Images outside these two labels may still receive confident predictions. No photograph establishes actual fibre composition. Confirm material with the tailor and enter it manually in Designs.

## Source and protocol

Rahman, Md Mijanur, Tarek Rahman, Fariha Abrin, Khadija Akter Bristy, Salah Uddin Bhuiyan and Sadia Sultana (2026). [TextileClass-7, version 1](https://doi.org/10.17632/m2h53zr39s.1), Mendeley Data. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The local script checks the inner ZIP against its published SHA-256. No dataset files are committed.

For this pilot the original dataset partitions were pooled, dated originals deduplicated by filename prefix and exact hash, and photos selected using generated contact sheets. The new training set uses 23 May 2026, validation uses 1 and 3 June, and testing uses 27 May. The exact manually selected indices in ml/selection.py are fixed before fitting. There are 40 training, 20 validation and 14 test images per class. Labels, packaging and similar-looking samples were avoided where possible. Physical sample identities are unavailable. Dates can group unrelated samples and the same fabric could appear on different dates. These results cannot establish performance on independent physical samples or in production. Backgrounds, colours and collection sessions are potential confounders.

The model starts from torchvision MobileNetV3 Small ImageNet weights. Fit a new head for one epoch and then unfreeze the last two feature blocks for four epochs. Training uses flips and small rotations. The lowest validation score with at least 80% precision among accepted predictions and 25% coverage (minimum five) sets the threshold. If none qualifies, reject all. Test metrics include all predictions before abstention. Latency includes batched image loading on CPU. The server verifies checkpoint checksum and always asks for confirmation.

## Reproduce in PowerShell

From the project root with Docker running

```powershell
New-Item -Force -ItemType Directory ml/datasets
curl.exe -fL https://data.mendeley.com/public-api/zip/m2h53zr39s/download/1 -o ml/datasets/full.zip
docker build -t vastraiq-training ml
docker run --rm -v "${PWD}/ml:/ml" vastraiq-training python pilot.py
docker run --rm -v "${PWD}/ml:/ml" vastraiq-training python selection.py
docker compose -f docker-compose.yml -f compose.fabric.yml up --build -d
```

The initial fit downloads the pretrained weights. Local output files are ml/output/fabric.pt and report.json. No paid API is needed. The optional worker is internal to Docker. Only signed-in users can submit JPEG or PNG, up to 3 MB and 12 megapixels. The service reads photos in memory and does not save them. Keep the worker off for the default manual workflow.

For future reviewed data, use ml/datasets/reviewed/class_name/unique_physical_sample_id/photo.jpg instead. Use globally unique sample IDs, review duplicates and consent, then run train.py instead of selection.py. The grouped splitter rejects repeated IDs across classes and duplicate files. Do not mix pilot and reviewed checkpoints.


## Measured pilot

[Evaluation and confusion matrix](pilot-results.json). MobileNetV3 Small got 22 of 28 correct before rejection, with macro F1 0.785. Of 14 denim photos, 2 were called wool. Of 14 wool photos, 4 were called denim. The validation threshold of 0.57364 rejected 7 of 28 predictions. Batched CPU evaluation including loading took 26.4 ms per photo on average. This is a small, manually selected, date-separated sample. Do not extrapolate to other fabrics or mobile cameras.
