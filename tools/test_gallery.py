import json
import tempfile
import unittest
from pathlib import Path

from gallery import ROOT, gallery, load


class CatalogTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.ports = Path(tmp.name)
        self.config = self.ports / "example-web/web/portarium.json"
        self.config.parent.mkdir(parents=True)
        self.game = dict(title='A & B', year=1993, genre="Strategy", engine="Example",
                         launcher="play/", game_files="Data", screenshot="1oom.png",
                         screenshot_alt='Choose "Play"')

    def read(self, **changes):
        self.config.write_text(json.dumps(dict(self.game, **changes)))
        return load("example-web", "portarium", self.ports)

    def test_refresh(self):
        source = (ROOT / "index.html").read_text()
        games = [self.read()]
        result = gallery(source, games)
        self.assertEqual(gallery(result, games), result)
        self.assertIn("https://portarium.github.io/example-web/play/", result)
        self.assertIn("https://github.com/portarium/example-web", result)
        self.assertIn("A &amp; B", result)
        self.assertIn("Choose &quot;Play&quot;", result)
        self.assertEqual(result.count("<article>"), 1)
        self.assertNotIn("ai-pavel.github.io", result)

    def test_invalid_paths(self):
        for change in (dict(launcher="//other.org/"), dict(screenshot="../icon.png")):
            with self.assertRaises(ValueError):
                self.read(**change)
