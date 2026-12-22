---
title: LRU Cache
group: 9
level: Medium
link: https://leetcode.com/problems/lru-cache/
---

Build a cache with a fixed capacity. `get(key)` returns the value, or -1 if it isn’t there. `put(key, value)` stores or updates a value, and if that takes the cache over capacity, the entry that was used *least recently* is thrown out. Both `get` and `put` count as using an entry. Both must run in constant time.

```text
capacity 2
put(1, 1), put(2, 2)
get(1)     →  1
put(3, 3)      (throws out 2)
get(2)     →  -1
```

## Understand the problem

*What is the unknown?* A data structure, for once. So the question becomes: what must it be able to do, and how fast?

Separate the parts of the condition.

- Find a value by its key.
- Mark an entry as just used.
- Find the entry that’s gone unused the longest.
- Remove it.

All of it in constant time.

> In the example, why was 2 thrown out and not 1? Entry 1 was older.

Because `get(1)` refreshed it. Reading is using. If your version throws out 1, it’s tracking age and not use.

## Devise a plan

Finding by key in constant time means a dictionary. That’s one of the four.

For the others, think of a stack of magazines on a coffee table. When you read one, you put it back on top. You never sort them. Yet the pile is always in order of last use, and the one at the bottom is the one nobody’s looked at for longest. When the pile gets too high, take from the bottom.

So we need an order in which something can be pulled out of the *middle* and moved to an end, in constant time. A Python list can’t: pulling from the middle makes everyone behind it shuffle up. A linked list can, if each node knows both neighbours. The two neighbours join hands and the node is free.

> The linked list can remove a node instantly if you’re holding it. How do you get hold of it without walking along the list?

The dictionary holds it for you. Store key → node, and each covers the other’s weakness. The dictionary finds, the list remembers the order.

## Carry it out

```python
class Node:
    def __init__(self, key=None, val=None):
        self.key, self.val = key, val
        self.older = self.newer = None

class LRUCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.nodes = {}
        self.bottom, self.top = Node(), Node()
        self.bottom.newer, self.top.older = self.top, self.bottom

    def _pull_out(self, node):
        node.older.newer, node.newer.older = node.newer, node.older

    def _put_on_top(self, node):
        below = self.top.older
        below.newer = self.top.older = node
        node.older, node.newer = below, self.top

    def get(self, key):
        if key not in self.nodes:
            return -1
        node = self.nodes[key]
        self._pull_out(node)
        self._put_on_top(node)
        return node.val

    def put(self, key, value):
        if key in self.nodes:
            self._pull_out(self.nodes[key])
        node = self.nodes[key] = Node(key, value)
        self._put_on_top(node)
        if len(self.nodes) > self.capacity:
            oldest = self.bottom.newer
            self._pull_out(oldest)
            del self.nodes[oldest.key]
```

`bottom` and `top` are traffic cones, one at each end. No real node is ever first or last, so neither helper has to ask whether a neighbour exists.

*Why does a node store its own key?* Look at the last line. We’ve got the oldest node from the list and have to delete it from the dictionary, and for that we need to know what it was filed under.

## Look back

Test an update: `put(1, 1)`, `put(1, 5)`, capacity 1. The old node leaves, the new one arrives, there’s one entry, nothing gets evicted. Test eviction right after a `get`, as in the example.

Every operation is a handful of pointer changes. O(1) time, O(capacity) space.

*Is there a shortcut?* Python’s `OrderedDict` has exactly this inside it:

```python
from collections import OrderedDict

class ShortLRUCache:
    def __init__(self, capacity):
        self.capacity, self.data = capacity, OrderedDict()

    def get(self, key):
        if key not in self.data:
            return -1
        self.data.move_to_end(key)
        return self.data[key]

    def put(self, key, value):
        self.data[key] = value
        self.data.move_to_end(key)
        if len(self.data) > self.capacity:
            self.data.popitem(last=False)
```

Say you know about it and ask which one they’d like. They usually want the first.

Then the conversation often moves on to real caches. What if several threads use it? (A lock, since even `get` changes the order.) What if entries should also expire? What if a nightly job reads everything once and flushes out all the useful entries? That last one is a genuine weakness of LRU, and bringing it up yourself makes a good impression.

**What people call it:** hash map plus doubly linked list.
