---
title: Lowest Common Ancestor of a BST
group: 5
level: Medium
link: https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/
---

You’re given a binary search tree and two nodes in it, `p` and `q`. Find the lowest node that has both of them below it. A node counts as being below itself.

```text
        6
      /   \
     2     8
    / \   / \
   0   4 7   9
      / \
     3   5

p = 2, q = 8  →  6
p = 2, q = 4  →  2
p = 3, q = 5  →  4
```

## Understand the problem

*What is the unknown?* The last common boss of two employees, going up the chart. And in the second example the boss is one of the two.

*Have you used all the data?* It’s a binary *search* tree. Everything to the left of a node is smaller, everything to the right is bigger. If your plan never mentions that, it would work on any tree, and you’re probably doing too much.

> Stand at the 6 and look for 3 and 5. Without seeing the rest of the tree, which way are they? How do you know they’re together?

Both are smaller than 6, so both are on the left.

## Devise a plan

Give two people the same directions from the station: one is going to 3, the other to 5. “Left at the 6.” Both go left. “Right at the 2.” Both go right. At the 4, one is told left and the other right, and they say goodbye.

The place where they part is the answer. Before it, they were still travelling together, so there was a lower common node to find. After it, they’re in different branches and have nothing in common.

> What if one of them has already arrived? Say you’re looking for 2 and 4, and you’re standing on the 2.

Then that’s it as well. One stops, the other goes on, and they’ve parted.

So walk down from the root. Both smaller, go left. Both bigger, go right. Anything else, stop.

## Carry it out

```python
def lowest_common_ancestor(root, p, q):
    node = root
    while node:
        if p.val < node.val and q.val < node.val:
            node = node.left
        elif p.val > node.val and q.val > node.val:
            node = node.right
        else:
            return node
```

The `else` covers three cases in one: they split, we’re on `p`, or we’re on `q`. You could write out the three separately. You’d gain nothing except places to make a mistake.

## Look back

*Can you check the argument?* At every step, both targets are below the node we’re on. We go left only when both are to the left, so it stays true. At the stopping point both are below us, but no single child has both. That’s what lowest means.

One path down the tree: O(h) time, where h is the height. No extra memory, not even recursion. In a balanced tree of a million nodes that’s about twenty steps.

*What if the tree weren’t ordered?* Then a node can’t tell which way to point, so you’d have to ask both sides: “is either of them in your part?” If both sides say yes, you’re the answer. That’s O(n), and it shows you what the ordering was worth.

**What people call it:** walking down a binary search tree.
