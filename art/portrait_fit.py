"""Frontal pigment calibration. Coordinates are pixels on the original sheet."""

from typing import NamedTuple
import numpy as np


class Fit(NamedTuple):
    # Horizontal centres at brow, nose, lips and chin, followed by eye
    # spacing (half), outside of nostril, mouth corner and cheek limits.
    center: tuple
    pupil: int
    wing: int
    corner: int
    temple: int
    # hairline, brow, pupils, nose tip, nostril, lip seam, chin underside
    lines: tuple
    tone: tuple


COMPANY = {
    2: Fit(
        (222, 224, 225, 222),
        60,
        32,
        49,
        121,
        (42, 131, 149, 207, 222, 273, 362),
        (132, 85, 66),
    ),
    3: Fit(
        (638, 641, 642, 642),
        59,
        29,
        47,
        114,
        (38, 123, 153, 206, 221, 270, 352),
        (172, 115, 91),
    ),
    4: Fit(
        (1059, 1062, 1063, 1063),
        60,
        32,
        48,
        122,
        (74, 122, 149, 200, 216, 268, 355),
        (166, 108, 81),
    ),
    5: Fit(
        (222, 226, 228, 224),
        64,
        37,
        51,
        139,
        (434, 540, 561, 614, 632, 692, 776),
        (147, 96, 76),
    ),
    6: Fit(
        (645, 651, 652, 651),
        62,
        34,
        50,
        118,
        (467, 536, 575, 616, 635, 684, 767),
        (105, 61, 44),
    ),
    8: Fit(
        (1063, 1066, 1068, 1066),
        65,
        42,
        55,
        134,
        (461, 532, 563, 610, 630, 686, 782),
        (100, 58, 43),
    ),
    10: Fit(
        (219, 221, 220, 218),
        60,
        33,
        49,
        123,
        (864, 959, 980, 1034, 1050, 1098, 1194),
        (135, 85, 56),
    ),
    12: Fit(
        (636, 637, 636, 634),
        65,
        35,
        52,
        124,
        (907, 971, 989, 1063, 1081, 1129, 1216),
        (116, 72, 56),
    ),
    13: Fit(
        (1056, 1057, 1057, 1055),
        64,
        42,
        52,
        133,
        (855, 924, 947, 989, 1005, 1074, 1171),
        (142, 76, 53),
    ),
    17: Fit(
        (982, 985, 983, 983),
        52,
        27,
        42,
        101,
        (117, 177, 195, 254, 268, 305, 369),
        (148, 92, 67),
    ),
    18: Fit(
        (992, 993, 994, 994),
        43,
        23,
        37,
        79,
        (735, 772, 782, 835, 850, 881, 938),
        (132, 107, 93),
    ),
}


def calibrate(fit, stations):
    hair, brow, eye, tip, nostril, mouth, chin = fit.lines
    between = lambda t: nostril + (mouth - nostril) * t
    marks = [
        hair,
        hair,
        (hair + brow) / 2,
        brow - (eye - brow) * 0.79,
        brow,
        eye,
        eye + (tip - eye) * 0.45,
        tip,
        nostril,
        between(0.2),
        between(0.6),
        mouth,
        mouth + (chin - mouth) * 0.22,
        mouth + (chin - mouth) * 0.59,
        mouth + (chin - mouth) * 0.9,
        chin,
        chin + 3,
        chin + 5,
        chin + 6,
        chin + 6,
    ]
    centers = np.interp(stations, [103, 118, 132, 150], fit.center)
    p, e = fit.pupil, fit.temple
    span = [
        0,
        0.284 * p,
        0.51 * p,
        0.755 * p,
        p,
        1.228 * p,
        1.493 * p,
        1.67 * p,
        0.92 * e,
        0.977 * e,
        e,
    ]
    return marks, centers, span


def pigment(fit, shape, u, y, dx):
    # Lateral cartilage and mouth width vary independently of the eyes.
    wing = fit.wing / (fit.pupil * shape.ala * 0.549)
    nose = np.exp(-(((y - 119) / 5.8) ** 2) - (u / (11 * shape.ala)) ** 4)
    lip = np.exp(-(((y - 132) / 5.5) ** 2) - (u / 17) ** 6)
    return dx * (1 + (wing - 1) * nose + (fit.corner / (fit.pupil * 0.79) - 1) * lip)
