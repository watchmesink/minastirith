"""Run the original parametric geometry and web optimization pipeline."""
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
subprocess.run(['node', str(ROOT / 'scripts/inlay.mjs')], cwd=ROOT, check=True)
subprocess.run([sys.executable, str(ROOT / 'scripts/textures.py')], check=True)
subprocess.run([sys.executable, str(ROOT / 'scripts/ithilien.py')], check=True)
subprocess.run([sys.executable, str(ROOT / 'scripts/ephel.py')], check=True)
subprocess.run([sys.executable, str(ROOT / 'scripts/country.py')], check=True)
subprocess.run([sys.executable, str(ROOT / 'assets/source/city.py'), *sys.argv[1:]], cwd=ROOT, check=True)
subprocess.run(['node', str(ROOT / 'scripts/plan-relief.mjs')], cwd=ROOT, check=True)
subprocess.run(['node', str(ROOT / 'scripts/pavement.mjs')], cwd=ROOT, check=True)
subprocess.run(['node', str(ROOT / 'scripts/mountain-light.mjs')], cwd=ROOT, check=True)
subprocess.run(['node', str(ROOT / 'scripts/river-light.mjs')], cwd=ROOT, check=True)
subprocess.run(['node', str(ROOT / 'scripts/hall-light.mjs')], cwd=ROOT, check=True)
subprocess.run(['node', str(ROOT / 'scripts/city-light.mjs')], cwd=ROOT, check=True)
subprocess.run([sys.executable, str(ROOT / 'scripts/build-collision.py')], cwd=ROOT, check=True)
subprocess.run(['node', str(ROOT / 'scripts/lanterns.mjs')], cwd=ROOT, check=True)
subprocess.run(['node', str(ROOT / 'scripts/optimize-assets.mjs')], cwd=ROOT, check=True)
