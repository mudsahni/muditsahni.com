---
title: Merge K Sorted Lists
group: 9
level: Hard
link: https://leetcode.com/problems/merge-k-sorted-lists/
---

You’re given `k` linked lists, each sorted in increasing order. Merge them into one sorted list and return its first node.

```text
1 → 4 → 5
1 → 3 → 4
2 → 6          →   1 → 1 → 2 → 3 → 4 → 4 → 5 → 6
```

Some lists may be empty. There may be no lists at all.

## Understand the problem

*Do you know a related problem?* Merge Two Sorted Lists. There were two queues, and the shortest person overall had to be at the front of one of them. That’s still true with k queues.

Let N be the total number of nodes. It’ll be useful for comparing plans.

> With two queues, one comparison told you who goes next. With k, how many people do you have to look at?

All k fronts, if you look afresh each time. That’s O(N · k).

## Devise a plan

Two ways to improve on it, and they come from two different questions.

**Can you avoid looking at all the fronts again?** After you take one person, only that queue’s front has changed. The other k − 1 are as they were. So keep the fronts in something that always knows its smallest and accepts one replacement cheaply. That’s a heap. Take the smallest, put in the next from the same queue. O(log k) each time.

**Can you use the old solution as it stands?** You can merge two lists. So merge the first two, merge the result with the third, and so on? It works, but the first list’s nodes get walked k times. Think of a knockout tournament. Pair up the lists and merge each pair. Now there are half as many. Pair up again.

> In the tournament, how many rounds are there? How much work is each round?

log₂ k rounds, and every round touches each node once at most. O(N log k), exactly like the heap. Two different ideas arrive at the same cost, which should make you trust both.

## Carry it out

The heap:

```python
import heapq

def merge_k_lists(lists):
    fronts = [(node.val, i, node) for i, node in enumerate(lists) if node]
    heapq.heapify(fronts)
    cone = last = ListNode()
    while fronts:
        _, i, node = heapq.heappop(fronts)
        last.next = node
        last = node
        if node.next:
            heapq.heappush(fronts, (node.next.val, i, node.next))
    return cone.next
```

What’s `i` for? Python compares tuples from left to right. If two values are equal it moves on to the next item, and if that’s a node, you get an error, because nodes can’t be compared. `i` is different for each list, so the comparison never gets that far. This one crashes a lot of otherwise perfect answers.

The tournament, using the function you already have:

```python
def merge_k_lists_tournament(lists):
    lists = lists or [None]
    while len(lists) > 1:
        lists = [merge_two_lists(lists[i], lists[i + 1] if i + 1 < len(lists) else None)
                 for i in range(0, len(lists), 2)]
    return lists[0]
```

An odd list out gets merged with nothing, which is a free pass to the next round.

## Look back

No lists: `None`. Lists that are all empty: `None`. One list: returned as it is.

O(N log k) time for both. The heap holds at most k entries.

*Which is better?* The tournament is less code if you already have the two-list merge. The heap has one great advantage: it never needs more than one node from each list at a time. So the lists could be files on disk that are far too big for memory. Sort chunks that fit, write them out, merge them with a heap. That’s how databases sort tables larger than their memory, and how a storage engine like Cassandra’s tidies up its files in the background.

You had already solved this for two lists. Pólya would call that the special case, and tell you to climb up from it.

**What people call it:** k-way merge with a heap, or divide and conquer.
