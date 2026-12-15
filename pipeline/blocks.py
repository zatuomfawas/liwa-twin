"""Separate broad plantations joined by thin rows, then fit a ring to each planting."""
import numpy as np
from scipy import ndimage
from shapely import MultiPoint, Polygon, STRtree, box, contains_xy, unary_union, points
from rasterio import features
from shapely.geometry import shape

# At 4 m resolution, keep cores at least 12 m inside the canopy mask. A lone
# windbreak has no interior this deep. Ignore small islands in an uneven grove.
INSET = 12
CORE_AREA = 1200
EIGHT = np.ones((3, 3), bool)


def grow(mask, seeds):
    """Grow in the planting only. Straight-line proximity can jump across a road or a bay."""
    out = seeds.copy()
    while True:
        missing = mask & (out == 0)
        if not missing.any():
            return out
        step = ndimage.maximum_filter(out, size=3)
        if not step[missing].any():
            raise ValueError("No connected seed")
        out[missing] = step[missing]


def partition(mask, rows, cols, cell, minimum):
    """Keep separate cores only when each resulting site has enough detections."""
    depth = ndimage.distance_transform_edt(np.pad(mask, 1))[1:-1, 1:-1]
    labels, n = ndimage.label(depth * cell >= INSET, EIGHT)
    keep = np.flatnonzero(np.bincount(labels.ravel())[1:] * cell**2 >= CORE_AREA) + 1
    while len(keep) > 1:
        parts = grow(mask, np.where(np.isin(labels, keep), labels, 0))
        counts = np.bincount(parts[rows, cols], minlength=n+1)
        if counts[keep].min() >= minimum:
            return parts[rows, cols], parts
        keep = keep[counts[keep] >= minimum]
    return np.ones(len(rows), int), mask.astype(int)


def trace(mask, tr):
    """Trace pixel edges. A sub-cell bridge joins pieces that touch at just a corner."""
    polys = [shape(g) for g, _ in features.shapes(mask.astype('uint8'), mask=mask, transform=tr)]
    bridges = []
    if len(polys) > 1:
        a, b, c, d = mask[:-1, :-1], mask[:-1, 1:], mask[1:, :-1], mask[1:, 1:]
        corners = (a & d & ~b & ~c) | (b & c & ~a & ~d)
        for row, col in zip(*np.nonzero(corners)):
            px, py = tr * (col + 1, row + 1)
            bridges.append(box(px - .5, py - .5, px + .5, py + .5))
    merged = unary_union(polys + bridges)
    if merged.geom_type != 'Polygon':
        raise ValueError('Disconnected planting')
    return Polygon(merged.exterior)


def fitted_outlines(raw, groups, lon, lat, kx, ky, lon0, lat0):
    """Fit straight sides only for well-supported blocks. Respect all neighbouring sites.

    Reserve unprocessed outlines as well as already fitted ones. Check actual float32
    positions against each rounded export, including trees that must remain outside.
    """
    x, y = lon.astype('f4').astype(float), lat.astype('f4').astype(float)
    locations = STRtree(points(x, y))
    # A tree can sit centimetres from a shared grid edge. Give it space on
    # the correct side before rounding the rings and the browser coordinates.
    xs, ys = (x - lon0) * kx, (y - lat0) * ky
    for i, poly in enumerate(raw):
        xx, yy = xs[groups == i], ys[groups == i]
        close = ~contains_xy(poly.buffer(-.5, quad_segs=1), xx, yy)
        for px, py in zip(xx[close], yy[close]):
            margin = box(px-.48, py-.48, px+.48, py+.48)
            for j, other in enumerate(raw):
                if j != i and other.intersects(margin):
                    raw[j] = other.difference(margin)
            raw[i] = raw[i].union(margin)
    index = STRtree(raw)
    counts = np.bincount(groups[groups >= 0])
    fitted, outlines, styles = [], [], []
    for i, base in enumerate(raw):
        # Fill small sawteeth in rows and allow two metres beyond the initial footprint.
        smooth = base.buffer(10, quad_segs=3).buffer(-8, quad_segs=3).simplify(3)
        # Estimate the row direction from the outer crowns, not raster stairs.
        members = groups == i
        trees = MultiPoint(np.column_stack((xs[members], ys[members])))
        rect = trees.minimum_rotated_rectangle.buffer(5, join_style=2)
        shapes = []
        if (rect.area <= 1.18 * base.area and base.intersection(rect).area >= .80 * rect.area
                and base.buffer(18, quad_segs=2).covers(rect)):
            shapes.append(('rectangle', rect))
        shapes.extend([('contour', smooth), ('contour', base.simplify(2.75)), ('contour', base)])
        nearby = index.query(base.envelope.buffer(40, quad_segs=1))
        neighbors = [fitted[j] if j < i else raw[j] for j in nearby if j != i]

        for kind, poly in shapes:
            if poly.geom_type != 'Polygon' or not poly.is_valid:
                continue
            poly = Polygon(poly.exterior)
            # Shared borders need a small rounding margin. Clip only the contact area.
            conflicts = [p for p in neighbors if poly.dwithin(p, .12)]
            if conflicts:
                poly = poly.difference(unary_union(conflicts).buffer(.12, quad_segs=1))
                if poly.geom_type != 'Polygon' or poly.is_empty or poly.interiors:
                    continue
                kind = 'contour'
            ring = [(round(px / kx + lon0, 7), round(py / ky + lat0, 7)) for px, py in poly.exterior.coords]
            exported = Polygon(ring)
            candidates = locations.query(exported)
            inside = candidates[contains_xy(exported, x[candidates], y[candidates])]
            if not exported.is_valid or len(inside) != counts[i] or (groups[inside] != i).any():
                continue
            fitted.append(poly)
            outlines.append((ring, exported.area * kx * ky))
            styles.append(kind)
            break
        else:
            raise ValueError(f'No valid outline for farm {i+1}')
    return outlines, styles
