"""Verify navigation, playback timing and decoded pictures of both prints."""
import base64
import json
from pathlib import Path
import subprocess
import sys

import numpy as np


def probe(path, plan, size):
    fields = ('stream=width,height,r_frame_rate,nb_frames,duration,pix_fmt,color_transfer,color_space,color_primaries,color_range'
              ':packet=pts_time,flags:chapter=start_time,end_time:chapter_tags=title')
    info = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
        fields, '-of', 'json', path,
    ]))
    stream, = info['streams']
    fps = plan['fps']
    assert [stream['width'], stream['height']] == size
    assert stream['r_frame_rate'] == f'{fps}/1'
    assert int(stream['nb_frames']) == plan['frames']
    assert abs(float(stream['duration']) - plan['frames'] / fps) <= .001
    # Presentation order can differ from packet order in the 1080p print.
    packets = sorted(info['packets'], key=lambda p: float(p['pts_time']))
    assert len(packets) == plan['frames']
    for i, packet in enumerate(packets):
        assert abs(float(packet['pts_time']) - i / fps) < .00001, (path, i)
    for shot, chapter in zip(plan['shots'], info['chapters'], strict=True):
        assert shot['title'] == chapter['tags']['title']
        assert 'K' in packets[shot['first']]['flags'], (path, shot['title'])
        assert abs(float(chapter['start_time']) - shot['first'] / fps) <= .001
        assert abs(float(chapter['end_time']) - (shot['first'] + shot['count']) / fps) <= .001
    return stream


def compare_colour(colour, plan):
    """Compare the same 16 x 9 areas in the encoded and pre-encode frames."""
    width, height = plan['referenceGrid']
    h, w = colour.shape[1:3]
    assert w % width == h % height == 0
    shots = []
    for shot in plan['shots']:
        frame = shot['referenceFrame']
        assert frame == shot['first'] + shot['count'] // 2
        raw = base64.b64decode(shot['referenceRgb'], validate=True)
        reference = np.frombuffer(raw, np.uint8).reshape(height, width, 3)
        blocks = colour[frame].reshape(height, h // height, width, w // width, 3)
        delta = blocks.mean(axis=(1, 3)) - reference
        shots.append({
            'view': shot['view'], 'frame': frame,
            'meanAbsoluteRgb': round(float(np.abs(delta).mean()), 4),
            'channelBias': [round(float(c), 4) for c in delta.mean(axis=(0, 1))],
            'maxCellChannel': round(float(np.abs(delta).max()), 4),
        })
    # Broad colour shifts or a wrong transfer function would contaminate
    # every block. Fine textural compression loss is outside this test.
    worst = max(shots, key=lambda row: row['meanAbsoluteRgb'])
    assert worst['meanAbsoluteRgb'] < 4, worst
    return {'grid': [width, height], 'meanAbsoluteRgb': round(float(np.mean(
        [shot['meanAbsoluteRgb'] for shot in shots])), 4), 'shots': shots}


def decode(path, plan):
    # Small area averages suffice to catch drops, flashes or a frozen eye.
    # Interpolate chroma before converting to RGB. The fast 4:2:0
    # shortcut in swscale can shift muted colours by two 8-bit levels.
    buf = subprocess.check_output([
        'ffmpeg', '-xerror', '-v', 'error', '-nostdin', '-threads', '5', '-i', path,
        '-map', '0:v:0', '-vf', 'scale=192:108:flags=area+accurate_rnd+full_chroma_int,format=rgb24',
        '-pix_fmt', 'rgb24', '-fps_mode', 'passthrough', '-f', 'rawvideo', '-',
    ])
    colour = np.frombuffer(buf, dtype=np.uint8).reshape(plan['frames'], 108, 192, 3)
    # Estimate Rec. 709 luma on the displayed 8-bit RGB values. Work in
    # short batches to bound the number of expanded temporary arrays.
    pictures = np.empty(colour.shape[:-1], dtype=np.uint8)
    for start in range(0, len(colour), 48):
        r, g, b = colour[start:start+48].astype(np.uint16).transpose(3, 0, 1, 2)
        pictures[start:start+48] = (54*r + 183*g + 19*b + 128) >> 8
    delta = np.abs(np.diff(pictures.astype(np.int16), axis=0)).mean(axis=(1, 2))
    lum = pictures.mean(axis=(1, 2))
    contrast = pictures.std(axis=(1, 2))
    stats = {
        'minLuma': float(min(lum)), 'maxLuma': float(max(lum)),
        'minContrast': float(min(contrast)), 'repeats': int((delta == 0).sum()),
        'maxJump': float(max(delta)), 'maxJumpAtFrame': int(np.argmax(delta) + 1),
    }
    assert min(contrast) > 0 and not stats['repeats'], (path, stats)
    return pictures, stats, compare_colour(colour, plan)


def main():
    stem = Path(sys.argv[1] if len(sys.argv) > 1 else 'dist/Minas-Tirith.mp4')
    plan = json.loads(stem.with_suffix('.json').read_text())
    output = stem.with_name(stem.stem + '-verification.json')
    report = {}
    primary = None
    for suffix, size in [('', [3840, 2160]), ('-1080p', [1920, 1080])]:
        path = stem.with_name(stem.stem + suffix + '.mp4')
        stream = probe(path, plan, size)
        frames, stats, colour = decode(path, plan)
        tags = {key: stream.get(key) for key in
                ('color_space', 'color_range', 'color_transfer', 'color_primaries')}
        if primary is None:
            primary = frames
            reference_tags = tags
        else:
            assert tags == reference_tags, (path, tags, reference_tags)
            difference = np.abs(frames.astype(np.int16) - primary).mean(axis=(1, 2))
            stats['meanLumaDifference'] = float(difference.mean())
            stats['maxFrameLumaDifference'] = float(difference.max())
        report[path.name] = {**stream, 'seekableChapters': len(plan['shots']), **stats,
                             'colourReference': colour}
        print(path.name, stats, 'mean RGB error', colour['meanAbsoluteRgb'], flush=True)
    output.write_text(json.dumps(report, indent=2) + '\n')


if __name__ == '__main__':
    main()
