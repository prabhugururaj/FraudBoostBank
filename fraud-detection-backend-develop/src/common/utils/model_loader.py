import importlib
import os
from pathlib import Path
import sys

def import_all_models():
    """
    Dynamically import all `models.py` modules under the given path.
    This ensures all SQLAlchemy models are registered to Base.metadata.
    """
    base_dir = Path(__file__).resolve().parents[2]  # this should point to the 'src' dir
    if str(base_dir) not in sys.path:
        sys.path.insert(0, str(base_dir))

    for root, dirs, files in os.walk(str(base_dir)):
        for file in files:
            if file == "models.py":
                full_path = Path(root) / file
                rel_path = full_path.relative_to(base_dir)
                module_str = ".".join(rel_path.with_suffix("").parts)
                importlib.import_module(module_str)
                
if __name__ == "__main__":
    import_all_models()