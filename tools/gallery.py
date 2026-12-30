"""Refresh static game cards or render the six GitHub previews."""
import argparse
from base64 import b64encode
import json
import os
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor
from html import escape
from pathlib import Path
from string import Template
from tempfile import TemporaryDirectory
from urllib.parse import urljoin
from urllib.request import urlopen

TOOLS = Path(__file__).resolve().parent
ROOT = TOOLS.parent
# Title size, words before line break (0 for one line), screenshot width.
LAYOUT = {
    "1oom-web": (88, 2, 640),
    "fallout1-web": (108, 0, 640),
    "fallout2-web": (100, 0, 640),
    "heroes3-web": (64, 3, 640),
    "arcanum-web": (98, 0, 640),
    "space-rangers-web": (81, 1, 672),
}


def load(name, owner, ports):
    site = f"https://{owner.lower()}.github.io/{name}/"
    if ports:
        game = json.loads((ports / name / "web/portarium.json").read_text())
    else:
        try:
            with urlopen(site + "portarium.json", timeout=20) as response:
                game = json.load(response)
        except (OSError, ValueError) as error:
            raise SystemExit(f"{site}portarium.json: {error}") from error
    for field in ("title", "genre", "engine", "game_files", "screenshot_alt"):
        if not isinstance(game[field], str) or not game[field].strip():
            raise ValueError(f"{name}: invalid {field}")
    if not isinstance(game["year"], int) or not 1900 <= game["year"] <= 2100:
        raise ValueError(f"{name}: invalid year")
    if not re.fullmatch(r"[A-Za-z0-9_-]+\.(png|webp)", game["screenshot"]):
        raise ValueError(f"{name}: invalid screenshot")
    if not re.fullmatch(r"\./|(?:[A-Za-z0-9_-]+/)+", game["launcher"]):
        raise ValueError(f"{name}: invalid launcher")
    image = ROOT / "art" / game["screenshot"]
    if not image.is_file():
        raise FileNotFoundError(image)
    repo = f"{owner}/{name}"
    play = urljoin(site, game["launcher"])
    if not ports and (game["repository"].lower() != repo.lower() or game["launcher_url"] != play):
        raise ValueError(f"{name}: unexpected published repository or launcher URL")
    return dict(game, name=name, repository=repo, launcher_url=play, image=image)


def card(game):
    title = escape(game["title"])
    play = game["launcher_url"]
    return f'''<article>
  <div class="browser">
    <div class="bar" aria-hidden="true"><span>{play.removeprefix("https://").rstrip("/")}</span></div>
    <img src="art/{game["screenshot"]}" alt="{escape(game["screenshot_alt"])}">
  </div>
  <div class="info">
    <small>{game["year"]} · {escape(game["genre"])}</small>
    <h2>{title}</h2>
    <div class="files">{escape(game["game_files"])}</div>
    <div class="links">
      <a class="play" href="{play}" aria-label="Play {title}">Play</a>
      <a class="source" href="https://github.com/{game["repository"]}" aria-label="{title} on GitHub">GitHub ↗</a>
    </div>
  </div>
</article>'''


def gallery(source, games):
    start = '<section aria-label="Games">\n'
    header, body = source.split(start)
    _, footer = body.split("</section>", 1)
    cards = [(game["year"], card(game)) for game in games]
    return header + start + "".join(html + "\n" for _, html in sorted(cards)) + "</section>" + footer


def render(games, output):
    template = Template((TOOLS / "preview.html").read_text())
    logo = re.search(r"<path [^>]+>", (ROOT / "icon.svg").read_text())[0]
    chrome = Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
    browser = os.environ.get("CHROME_BIN", str(chrome) if chrome.exists() else "google-chrome")
    output.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory() as tmp:
        page = Path(tmp).resolve() / "preview.html"
        for game in games:
            name = game["name"]
            size, split, width = LAYOUT[name]
            words = escape(game["title"]).split()
            title = " ".join(words)
            if split and split < len(words):
                title = " ".join(words[:split]) + "<br>" + " ".join(words[split:])
            image = game["image"]
            uri = f"data:image/{image.suffix[1:]};base64," + b64encode(image.read_bytes()).decode()
            page.write_text(template.substitute(
                title=title, year=game["year"], genre=escape(game["genre"]),
                engine=escape(game["engine"]), image=uri,
                logo=logo, size=size, width=width))
            shot = page.with_suffix(".png")
            subprocess.run([browser, "--headless", "--disable-background-networking",
                            "--no-first-run", f"--user-data-dir={tmp}/profile",
                            "--hide-scrollbars", "--force-device-scale-factor=1",
                            "--window-size=1280,640", f"--screenshot={shot}", page.as_uri()],
                           check=True, timeout=30, stderr=subprocess.PIPE)
            (output / f"{name}.png").write_bytes(shot.read_bytes())
            shot.unlink()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ports", type=Path, help="Read local checkouts instead of Pages")
    parser.add_argument("--owner", default=os.environ.get("GITHUB_REPOSITORY_OWNER"))
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true")
    mode.add_argument("--previews", type=Path, metavar="DIR")
    args = parser.parse_args()
    owner = args.owner
    if not owner:
        remote = subprocess.check_output(["git", "remote", "get-url", "origin"], cwd=ROOT, text=True)
        owner = re.split(r"github\.com[:/]", remote)[-1].split("/")[0]
    if not re.fullmatch(r"[A-Za-z0-9-]+", owner):
        parser.error("Specify a GitHub owner with --owner")
    with ThreadPoolExecutor(len(LAYOUT)) as pool:
        games = list(pool.map(lambda name: load(name, owner, args.ports), LAYOUT))
    if args.previews:
        render(games, args.previews)
    else:
        index = ROOT / "index.html"
        original = index.read_text()
        updated = gallery(original, games)
        if updated != original:
            if args.check:
                raise SystemExit("Cards out of date. Run tools/gallery.py")
            index.write_text(updated)
