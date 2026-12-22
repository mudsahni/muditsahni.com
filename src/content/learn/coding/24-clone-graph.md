---
title: Clone Graph
group: 4
level: Medium
link: https://leetcode.com/problems/clone-graph/
---

You’re given one node of a connected, undirected graph. Each node has a value and a list of its neighbours. Make a complete copy with brand new nodes, joined up the same way, and return the copy of the node you were given.

```text
1 — 2
|   |
4 — 3        →  the same square, made of new nodes
```

If you’re given nothing, return nothing.

## Understand the problem

*What’s given?* One node. Everything else has to be discovered by following neighbours.

*What is the condition?* No new node may point at an old one. If your copy of 1 has the original 2 as its neighbour, you’ve built half a copy and glued it to the original.

> Start copying the square by hand: copy 1, then its neighbour 2, then 2’s neighbour… 1. What do you do now?

If you make another copy of 1, that one needs a copy of 2, which needs a copy of 1. You’ll run out of paper.

## Devise a plan

A tree would be easy: copy this node, then copy each of its branches. *What’s different here?* There are ways back to where you’ve been. And when you return to 1, you need to find *the copy you already made* and connect it.

Think about photocopying a set of paper files that refer to each other. “See the Sharma file.” When you meet that line you check your list. If there’s a Sharma copy on it already, point to that. If not, make a blank copy, write it on the list, and then fill it in.

So we need a list that goes from original to copy. A dictionary.

> Look at the order: blank copy, write it on the list, then fill it in. What goes wrong if you fill it in first and write it down later?

Filling in 1 leads to 2, which leads back to 1, which isn’t on the list yet. And off you go for ever. The entry has to exist before it’s finished.

## Carry it out

```python
def clone_graph(node):
    copies = {}

    def copy(original):
        if original in copies:
            return copies[original]
        twin = Node(original.val)
        copies[original] = twin
        for friend in original.neighbors:
            twin.neighbors.append(copy(friend))
        return twin

    return copy(node) if node else None
```

The dictionary does two jobs here. It stops us going round in circles, and it guarantees one twin per original.

The key is the node itself and not its value. Here the values happen to be unique, but building on that when you don’t need to is asking for trouble.

## Look back

Check the square. Copy 1, go to 2, and 2 asks for 1. It’s on the list, unfinished, and that’s fine. 2 needs a reference to twin 1, not a completed twin 1. By the time everything returns, everyone’s list of friends is full.

With N nodes and E connections, each node is copied once and each connection is followed from both ends: O(N + E) time. O(N) space for the dictionary and the calls.

One node with no neighbours gives one new node with no neighbours. Nothing gives nothing.

*What do you keep?* Two things. When a structure can lead you back to where you’ve been, you need a record of where you’ve been. And when things refer to each other in a circle, create first and connect afterwards. Loading rows from a database that point at each other has exactly this problem.

**What people call it:** graph traversal with a hash map of copies.
