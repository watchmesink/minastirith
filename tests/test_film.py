"""Colour proof from the film recorder, independent of Playwright and WebCodecs."""
import base64
from pathlib import Path
import runpy
import unittest

import numpy as np


check = runpy.run_path(str(Path(__file__).resolve().parents[1] / 'scripts/check-film.py'))


class FilmColour(unittest.TestCase):
    def setUp(self):
        # Distinct temporal, horizontal and vertical signals. Swapping the
        # two axes or frames would preserve the global average of a ramp.
        y, x = np.indices((9, 16))
        cells = np.stack((15 + 13*x, 33 + 21*y, 210 - 8*x - 3*y), axis=-1).astype('uint8')
        frames = np.stack([np.roll(cells, i*3, axis=1) for i in range(5)])
        self.pictures = frames.repeat(12, 1).repeat(12, 2)
        self.plan = dict(referenceGrid=[16, 9], shots=[
            dict(view=str(j), referenceFrame=j, first=j-1, count=2,
                 referenceRgb=base64.b64encode(frames[j].tobytes()).decode())
            for j in (1, 3)
        ])

    def test_cells_match_the_pre_encoder_frame(self):
        sample = check['compare_colour'](self.pictures, self.plan)
        self.assertEqual(sample['meanAbsoluteRgb'], 0)
        self.assertEqual([s['frame'] for s in sample['shots']], [1, 3])
        # Estimate bias on an area, independent of fine alternating noise.
        self.pictures[:, ::2] += 7
        self.pictures[:, 1::2] -= 3
        sample = check['compare_colour'](self.pictures, self.plan)
        self.assertEqual(sample['shots'][1]['channelBias'], [2, 2, 2])

    def test_resolves_wrong_time_colour_and_orientation(self):
        for fault in (self.pictures[..., ::-1], self.pictures+9, self.pictures[:, ::-1],
                      np.roll(self.pictures, 1, axis=0)):
            with self.assertRaises(AssertionError):
                check['compare_colour'](fault, self.plan)
