---
title: Proximity Service and Ride Matching
group: 7
---

*“Design the part of Uber that finds nearby drivers and gives a rider one of them.”*

## Understand the problem

*What is the unknown?* Two things in a row. First: who’s near? Then: who gets the job? The first is about geometry, the second about promises. Keep them apart.

Ask:

- What’s “near”: distance on the map, or minutes by road? A driver 300 metres away across a river isn’t near.
- How often do drivers report where they are?
- One offer at a time, or several?
- How long can a rider wait for an answer?

> A driver’s position from 10 seconds ago. Do you need to keep it? What about the position from this morning?

For matching, only the newest matters. The next will replace it in a few seconds. That tells you what kind of storage to use: fast and forgetful. (For receipts and disputes you do want the trail. Send a copy to a log, and keep it out of this path.)

Numbers: a million drivers online, reporting every 4 seconds: 250,000 writes a second. Ride requests: maybe 500 a second. How unusual. We write 500 times more often than we search.

## Devise a plan

*Try the plain plan.* A table with latitude and longitude. For each request, calculate the distance to a million drivers. Absurd. With an index on latitude? That gives you everyone in a stripe round the whole planet. The trouble is that an index sorts by *one* thing, and a map has two directions.

*Can you turn it into something you know how to look up?* Draw a grid over the map. Give each square a name. “Who’s near me?” becomes “who’s in my square?”, and that’s a dictionary.

> I’m standing one step from the edge of my square. The nearest driver’s on the other side of the line. What does my lookup say?

Nobody. So look in the neighbouring squares too, nine in all. How big should a square be? Too big and you get half the city. Too small and you have to search a hundred of them. About the size of the distance you’d normally search is right, and if you find too few drivers, go out another ring.

There are several ways of naming squares. *Geohash* makes a string, where a longer string is a smaller square. *Quadtrees* divide busy areas more finely. Uber built [H3](https://www.uber.com/us/en/blog/h3/), which uses hexagons. Why hexagons? A square has two kinds of neighbours, sides and corners, and the corners are farther away. All six neighbours of a hexagon are the same distance from it. Any of the three will do in an interview. Choose one and say why.

**Then the second part.** Offer the ride to the best driver. If two riders are both offered Ravi at the same moment, somebody’s going to be disappointed. It’s the last hotel room again, on wheels. Take first, ask after.

## Carry it out

```flow
Driver’s phone -(position every 4 s)-> Location service -> Drivers by cell (memory)
Rider’s phone -> Matching service -(who is near?)-> Drivers by cell (memory)
Matching service -(how long by road?)-> Travel time service
Matching service -(claim, then offer)-> Driver’s phone
Matching service -> Trips database
```

The map, in a few lines:

```python
from math import floor

class DriverMap:
    def __init__(self, cell_size=0.01):
        self.cell_size = cell_size
        self.cells = {}
        self.where = {}

    def _cell(self, lat, lng):
        return floor(lat / self.cell_size), floor(lng / self.cell_size)

    def move(self, driver, lat, lng):
        cell = self._cell(lat, lng)
        old = self.where.get(driver)
        if old != cell:
            if old is not None:
                self.cells[old].discard(driver)
            self.cells.setdefault(cell, set()).add(driver)
            self.where[driver] = cell

    def near(self, lat, lng, enough=5, max_rings=4):
        row, col = self._cell(lat, lng)
        found = set()
        for ring in range(max_rings + 1):
            for r in range(row - ring, row + ring + 1):
                for c in range(col - ring, col + ring + 1):
                    found |= self.cells.get((r, c), set())
            if ring >= 1 and len(found) >= enough:
                break
        return found
```

`near` always looks at least one ring beyond the rider’s own cell. That’s the person standing at the edge. A hundredth of a degree is about 1.1 km from north to south. From east to west it shrinks as you go towards the poles, and that’s one reason why real systems use a proper library.

A driver who stays in the same cell costs next to nothing. A real version also stores the exact position and the time. If someone’s been silent for 30 seconds, treat them as gone.

**Choosing.** Take the 20 nearest by straight line, then ask for real travel times by road for those 20 only. Cheap and rough first, expensive and exact on what’s left. Search engines work like that as well.

**Offering.** First *claim* the driver: set `available → offered to trip 77`, only if they’re still available, in one step. Then send the offer, with 15 seconds to answer. If they refuse, or stay silent, release them and go to the next. The claim must expire by itself, in case our server dies while holding it. And each trip is handled by one worker at a time, so that a rider can’t end up with two cars.

**Is the nearest driver the best?** Rider A and rider B ask within a second of each other. Ravi’s closest to both, but B’s only other option is far away. If you wait two seconds and look at both requests together, you can give everyone a shorter wait overall. Matching in small batches beats grabbing the nearest. Bring this up as an improvement, not as your first version.

## Look back

- **We lose the machine that holds a city’s drivers.** Within 4 seconds they’ve all reported again, and the map has rebuilt itself. It’s the reward for storing only things that are quickly replaced. A spare copy covers the gap.
- **A concert ends.** 50,000 people in one cell. That cell is hot, so use smaller ones there and more copies for reading.
- **Phones go quiet.** In a tunnel, don’t drop the driver at once. Do lower your trust in the position as it gets older.
- **The travel time service is slow.** Use straight-line distance with a correction for the city. A decent match now is better than a perfect one in 10 seconds.

**At ten times the load?** Split by region. A rider in Delhi never needs a driver in Mumbai, so cities are nearly independent, and a failure stays local. Cities differ enormously in size, though, so divide by cells and not by name. Also, can a parked driver report less often? Saving updates at the source is the cheapest scaling there is.

**Moving to it?** Run the new matching in the shadows: same requests, record what it *would* have done, compare the waiting times. Then switch over one small city. You can’t half-switch a city, since both systems would be handing out the same drivers.

**What does it cost?** 250,000 small messages a second, mostly saying “still here”. Send less when standing still, and pack several positions into a message.

*What did we do?* We turned “near” into “equal”. Computers are poor at near and superb at equal. Once nearby things share a label, everything you know about dictionaries works on a map.
