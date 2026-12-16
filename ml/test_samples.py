import tempfile
import unittest
from pathlib import Path

from samples import partition


class SplitTest(unittest.TestCase):
    def test_groups(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for i in range(10):
                folder = root / str(i % 2) / str(i)
                folder.mkdir(parents=True)
                for k in range(2):
                    (folder / f"{k}.jpg").write_bytes(bytes([i, k]))
            _, parts = partition(root)
            self.assertEqual([len(p) for p in parts.values()], [12, 4, 4])
            self.assertEqual(
                sum(len({p.parent for p, _ in part}) for part in parts.values()), 10
            )
            (root / "0" / "0" / "0.jpg").write_bytes(bytes([1, 1]))
            with self.assertRaises(ValueError):
                partition(root)
