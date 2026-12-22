---
title: Number of Connected Components in an Undirected Graph
group: 9
level: Medium
link: https://leetcode.com/problems/number-of-connected-components-in-an-undirected-graph/
linkNote: Needs LeetCode Premium
---

There are `n` nodes, numbered from 0, and a list of edges, each joining two of them. How many separate groups are there?

```text
n = 5, edges = [[0, 1], [1, 2], [3, 4]]  →  2
n = 5, edges = [[0, 1]]                  →  4
```

## Understand the problem

*What’s a group?* Nodes you can get between by following edges, however many it takes. A node with no edges is a group of its own, which is why the second example gives 4.

*Have you seen it before?* You have, dressed as a map. Number of Islands: find an unvisited cell, add one, paint everything you can reach. Do the same here and you’re done, in O(n + e).

> So why bother with another method? Suppose the edges arrive one at a time over a year, and somebody asks for the count every evening.

You’d repaint the world every evening. It would be nice to simply update the number as each edge comes in.

## Devise a plan

Imagine n strangers at a party. n groups of one. Each edge is an introduction. If the two are in different groups, their groups merge, and there’s one group fewer. If they’re already in the same one, nothing changes.

So the answer is n minus the number of introductions that merged something. All we need is a quick way to ask: *are these two in the same group already?*

Give each group a spokesperson. At first everyone speaks for themselves. To merge two groups, one spokesperson agrees to follow the other. To find out which group you’re in, ask who you follow, then ask who they follow, until you reach someone who follows nobody. Two people are in the same group if they end up at the same spokesperson.

> This chain of “I follow him, he follows her” could grow very long. What might you do about that, having just walked it?

Now that you know the spokesperson, point directly at them. Next time it’s one step.

## Carry it out

```python
def count_components(n, edges):
    follows = list(range(n))

    def spokesperson(x):
        while follows[x] != x:
            follows[x] = follows[follows[x]]
            x = follows[x]
        return x

    groups = n
    for a, b in edges:
        a, b = spokesperson(a), spokesperson(b)
        if a != b:
            follows[a] = b
            groups -= 1
    return groups
```

`follows[x] = follows[follows[x]]` makes each person on the way skip one link. It flattens the chain as we walk it, for free.

Notice that we join the *spokespeople*, not the two who were introduced. If you wrote `follows[a] = b` with the original two, the rest of a’s group would be left behind.

## Look back

No edges: n. The same edge twice: the second does nothing.

With this shortcut, and by always attaching the smaller group to the larger, each operation takes practically constant time. The exact bound involves a function that stays below 5 for any number you’ll ever meet. Without tracking sizes, as here, it’s O(log n) on average per operation, and nobody has ever complained.

*What can this do that painting can’t?* It copes with edges that arrive over time. *And what can’t it do?* Deal with edges being removed. A merge doesn’t remember how to come apart.

It’s called union-find. The name is dull and it does what it says. Reach for it when the question is “are these two connected *yet*?”

**What people call it:** union-find (disjoint sets).
