---
title: Redundant Connection
group: 9
level: Medium
link: https://leetcode.com/problems/redundant-connection/
---

A tree with `n` nodes, numbered from 1, has had one extra edge added, so it now contains exactly one ring. You’re given the edges in a list. Find an edge you can remove to make it a tree again. If several would do, return the one that comes last in the list.

```text
[[1, 2], [1, 3], [2, 3]]                  →  [2, 3]
[[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]]  →  [1, 4]
```

## Understand the problem

*What is a tree here?* Everything is connected, with no rings. n nodes need exactly n − 1 edges. We’ve been given n, so there’s one too many.

*What is the condition on the answer?* Any edge of the ring could go. In the second example the ring is 1-2-3-4, and 1-5 isn’t part of it. Remove 1-5 and you’d cut off node 5 while the ring lives on. Of the ring’s four edges, `[1, 4]` is last in the list.

> Build the second example yourself, adding one edge at a time. At which moment does the ring appear?

When you add `[1, 4]`. Before it, no ring. After it, one.

## Devise a plan

So here’s the thought. Go through the edges in order and add them one by one. The first edge that closes a ring is the one that completes *the* ring, since there’s only one. All its other edges are already in place, so this is the last of them in the list. That’s precisely the edge they want.

How do you know an edge is about to close a ring? It joins two nodes that could already reach each other. It gives them a second route.

> Which method did you learn yesterday, or an hour ago, that answers “are these two connected yet?”

The party, with its spokespeople. Introduce two people. If they turn out to be in the same group, the introduction was unnecessary. Return it.

## Carry it out

```python
def find_redundant_connection(edges):
    follows = list(range(len(edges) + 1))

    def spokesperson(x):
        while follows[x] != x:
            follows[x] = follows[follows[x]]
            x = follows[x]
        return x

    for a, b in edges:
        x, y = spokesperson(a), spokesperson(b)
        if x == y:
            return [a, b]
        follows[x] = y
```

n edges means n nodes, and they’re numbered from 1. So the list has one more slot and slot 0 goes unused.

This is Number of Connected Components with the interesting line turned inside out. There we cared about the introductions that *did* merge something. Here we want the one that didn’t.

## Look back

A triangle: 1-2 merges, 1-3 merges, 2-3 finds both with the same spokesperson. Return `[2, 3]`.

O(n) operations, each practically constant.

*Could you do it without union-find?* Before adding each edge, search the graph built so far to see whether one end can reach the other. That’s O(n) per edge, O(n²) altogether, and fine for small inputs. Say so if the other method won’t come to mind. A working plan that you can explain beats a clever one you half remember.

*What would change if edges had a direction?* Quite a lot, and that’s a well-known harder version. A node might have two parents, or there might be a ring, or both at once. You’d have to take the cases separately. It’s a good exercise in Pólya’s first step: the code is short once you’ve really listed what can go wrong.

**What people call it:** union-find (disjoint sets).
