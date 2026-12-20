"""Transfer loose stone onto the same metre grid as the light bake."""
from pathlib import Path
import sys

import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'assets/source'))
from weathering import scree


if __name__ == '__main__':
    size,step=map(int,sys.argv[1:])
    bed=np.frombuffer(sys.stdin.buffer.read(),dtype=np.float32).reshape(size,size)
    cover=scree(bed.astype(float),step)
    # Keep alpha high enough to round-trip the other channels on browsers
    # storing an intermediate image with premultiplied colours.
    sys.stdout.buffer.write(np.rint(255.-144.*cover).astype(np.uint8).tobytes())
