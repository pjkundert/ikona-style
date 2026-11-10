# Exact polygon-intersection interference check for the 'derived' profile: the moving pinion polygon is
# intersected with the ring's material (annulus minus the ring's inner outline) over one tooth period.
import json, sys, numpy as np
from shapely.geometry import Polygon, Point
from shapely import affinity
import os
D = json.load(open(os.environ.get('OUTLINES', '/tmp/derived-outlines.json'))); res = {}
for key, g in D.items():
    Z1, Z2, e, m = g['Z1'], g['Z2'], g['e'], g['m']
    ring_hole = Polygon(g['ring']).buffer(0)
    R = max(np.hypot(*np.array(g['ring']).T)) + 2 * m
    ring_mat = Point(0, 0).buffer(R, 512).difference(ring_hole)
    pin0 = Polygon(g['pinion']).buffer(0)
    steps = int(sys.argv[1]) if len(sys.argv) > 1 else 200
    worst_area, worst_depth = 0.0, 0.0
    for s in range(steps):
        phi = (2 * np.pi / Z2) * s / steps; psi = phi * Z2 / Z1
        # pinion pose in the ring frame: rotate by phi about own centre, move to (0,e), rotate by -psi about O1
        p = affinity.rotate(pin0, phi, origin=(0, 0), use_radians=True)
        p = affinity.translate(p, 0, e)
        p = affinity.rotate(p, -psi, origin=(0, 0), use_radians=True)
        try: inter = p.intersection(ring_mat)
        except Exception:  # duplicate vertices from the fillet joins: snap to a 1e-9 grid and retry
            import shapely; inter = shapely.set_precision(p, 1e-9).intersection(shapely.set_precision(ring_mat, 1e-9))
        if not inter.is_empty and inter.area > worst_area:
            worst_area = inter.area
            # depth estimate: max distance of intersection-region points from the ring boundary
            worst_depth = max(ring_hole.exterior.distance(Point(c)) for c in np.array(inter.exterior.coords if inter.geom_type == 'Polygon' else [pt for gg in inter.geoms for pt in gg.exterior.coords]))
    res[key] = {'steps': steps, 'maxOverlapArea_m2': worst_area / m**2, 'maxOverlapDepth_m': worst_depth / m}
    print(key, res[key], flush=True)
json.dump(res, open('data/derived-exact-overlap.json', 'w'), indent=1)
