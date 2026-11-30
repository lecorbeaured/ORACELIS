#!/usr/bin/env python3
"""Regenerate the nodeTransits table embedded in js/nodes.js.

Usage:
    python3 scripts/gen_node_transits.py 1940-01-01 2040-12-31

No dependencies. Uses the TRUE lunar North Node (tropical, of date):
mean node plus the periodic terms from Meeus, Astronomical Algorithms, ch. 47,
sampled daily at 12:00 UTC. A row's dates are the calendar days (UTC) on which
the node is in that sign at noon. The true node wobbles by about 1.5 degrees,
so near an ingress it can cross a boundary, come back, and cross again. The
ingress date is the FIRST day the node reaches the new sign (the convention in
published ingress tables); later dips back are ignored. The first row begins
with whatever sign the node is in on the start date.
"""
import math
import sys
from datetime import date, timedelta

SIGNS = ["aries", "taurus", "gemini", "cancer", "leo", "virgo",
         "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"]


def true_node(jd):
    t = (jd - 2451545.0) / 36525.0
    omega = 125.0445479 - 1934.1362891 * t + 0.0020754 * t * t + t ** 3 / 467441 - t ** 4 / 60616000
    d = math.radians(297.8501921 + 445267.1114034 * t - 0.0018819 * t * t)
    m = math.radians(357.5291092 + 35999.0502909 * t)
    mp = math.radians(134.9633964 + 477198.8675055 * t + 0.0087414 * t * t)
    f = math.radians(93.2720950 + 483202.0175233 * t - 0.0036539 * t * t)
    lp = math.radians(218.3164477 + 481267.88123421 * t - 0.0015786 * t * t)
    corr = (-1.4979 * math.sin(2 * (d - f)) - 0.1500 * math.sin(m)
            - 0.1226 * math.sin(2 * d) + 0.1176 * math.sin(2 * f)
            - 0.0801 * math.sin(2 * (lp - f)))
    return (omega + corr) % 360.0


def jd_noon(day):
    return day.toordinal() + 1721424.5 + 0.5  # JD of 12:00 UTC (JD of 00:00 UTC is ordinal + 1721424.5)


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    first, last = date.fromisoformat(sys.argv[1]), date.fromisoformat(sys.argv[2])
    cur = int(true_node(jd_noon(first)) // 30)
    runs = [[first, first, cur]]
    day = first
    while day <= last:
        s = int(true_node(jd_noon(day)) // 30)
        if s == (cur - 1) % 12:  # first crossing into the next sign (nodes run backward)
            cur = s
            runs.append([day, day, cur])
        else:                    # same sign, or a brief wobble back: ignore
            runs[-1][1] = day
        day += timedelta(days=1)
    for start, end, s in runs:
        print("  ['%s', '%s', '%s']," % (start, end, SIGNS[s]))


if __name__ == "__main__":
    main()
