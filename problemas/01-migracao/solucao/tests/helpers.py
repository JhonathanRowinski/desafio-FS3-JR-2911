import json
from pathlib import Path
from typing import Any


def read_json(path: Path) -> Any:
    """Read a JSON file and return its contents."""
    with path.open("r", encoding="utf-8") as file:
        return json.load(file)