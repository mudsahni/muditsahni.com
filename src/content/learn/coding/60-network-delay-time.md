---
title: Network Delay Time
group: 10
level: Medium
link: https://leetcode.com/problems/network-delay-time/
---

There’s a network of `n` nodes, numbered from 1. Each connection `[u, v, w]` runs one way, from u to v, and takes `w` time. A signal starts at node `k` and spreads along every connection it can. How long until all the nodes have received it? Return -1 if some never do.

```text
times = [[2, 1, 1], [2, 3, 1], [3, 4, 1]], n = 4, k = 2  →  2
times = [[1, 2, 1]], n = 2, k = 2                        →  -1
```

## Understand the problem

*What is the unknown?* The moment when the last node hears. Each node hears the signal by its *quickest* route, so we need the shortest time to every node, and then the largest of those.

*What’s the condition?* Connections go one way. In the second example the signal starts at 2, and the only connection leads towards 2, so 1 never hears.

> How’s this different from Rotting Oranges?

There, each step took one minute, so everything one step away was reached before anything two steps away. Now one connection may take 1 and another 50, and three quick hops can beat one slow one. The rings are the wrong shape.

## Devise a plan

*If you can’t solve it, keep a part of it.* Rings worked because they handled places in the order in which they were reached. Let’s keep *that*, and give up counting steps.

Start at k at time 0. Its connections give you a few expected arrivals: “node 1 at time 4, node 3 at time 1”. Which of these can you be *sure* of?

> Node 3 at time 1 is the earliest on the list. Could a quicker route to node 3 turn up later?

It would have to go through somewhere else first, and everywhere else is at 1 or later. Times are never negative, so the detour can’t arrive earlier. Node 3 is settled at 1.

Now that it’s settled, its own connections give new expected arrivals: “node 1 at 1 + 2 = 3”, which beats 4. Then take the earliest one again. Each time, the earliest arrival on the list is certain.

It’s an arrivals board at an airport. You only ever deal with the next to land. “The next to land, from a list that keeps changing” means a heap.

## Carry it out

```python
import heapq
from collections import defaultdict

def network_delay_time(times, n, k):
    roads = defaultdict(list)
    for u, v, w in times:
        roads[u].append((v, w))

    settled = {}
    arrivals = [(0, k)]
    while arrivals:
        time, node = heapq.heappop(arrivals)
        if node in settled:
            continue
        settled[node] = time
        for neighbour, cost in roads[node]:
            if neighbour not in settled:
                heapq.heappush(arrivals, (time + cost, neighbour))
    return max(settled.values()) if len(settled) == n else -1
```

A node may be on the board several times, with different arrival times. We don’t go looking for old entries to correct. The earliest comes off first and settles the node, and later ones find it settled and get ignored.

The time comes first in the pair, because that’s what the heap compares. Put the node first and it’ll happily process them in numerical order and give you nonsense.

## Look back

One node: it’s settled at 0, and the answer is 0. A node that can’t be reached never gets on the board, and the count at the end is short. −1.

With E connections, each goes on the heap at most once: O(E log E) time, O(n + E) space.

*Did you use all the conditions?* The proof needed times that are never negative. With a negative connection, an “earliest” arrival could be undercut later and the certainty is gone. For that you’d go through all the connections n − 1 times, improving what you can. It’s slower and has a different name, Bellman–Ford. What we’ve built is Dijkstra’s algorithm. By his own account he worked it out in about twenty minutes, sitting on a café terrace in Amsterdam without pencil or paper.

Which means that he solved it in his head first and wrote the code later. You’re in good company.

**What people call it:** Dijkstra’s algorithm.
