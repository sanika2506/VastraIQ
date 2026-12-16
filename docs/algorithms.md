# Cutting benchmark

Run `docker compose run --rm api pytest -qs test_packing.py`. Seed 42 generates 100 synthetic rolls of width 1,400 mm and length 50,000 mm. Each has 50 rectangles with random integer widths 100–700 mm and heights 150–900 mm. Alternate pieces can rotate. Seam allowance is 10 mm per edge and spacing is 5 mm.

On Docker Desktop with Python 3.13 and an AMD Ryzen 3 7320U all 100 cases passed. Mean per-case reduction in consumed length was 1.0706% against first-fit decreasing shelves. Maximum measured optimizer time was 98.32 ms excluding HTTP and storage. These numbers do not predict performance on actual garments.

The engine tries MaxRects ordered by area, longest side and height, preferring a low bottom edge then a tight short side. It keeps the shelf result if shorter. Every candidate is checked independently for completeness, dimensions, orientation, boundaries and pairwise gaps. Baseline length can exceed the available roll for comparison. Only feasible selected results are returned. No fit means the heuristics failed, not a proof of impossibility.

Utilization includes seams and excludes gaps from pattern area. Savings are relative to the shelf length. Remaining length is the full-width strip beyond the last piece. No fold, defect, matching print or irregular outlines. SVG files are unscaled previews. A tailor must check dimensions and grain before cutting.

