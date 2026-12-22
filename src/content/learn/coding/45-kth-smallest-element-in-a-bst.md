---
title: Kth Smallest Element in a BST
group: 8
level: Medium
link: https://leetcode.com/problems/kth-smallest-element-in-a-bst/
---

Given the root of a binary search tree and a number `k`, return the k-th smallest value in it, counting from 1.

```text
    3
   / \
  1   4       k = 1  →  1
   \          k = 3  →  3
    2
```

## Understand the problem

*What’s given?* A search tree: smaller to the left, larger to the right, at every node.

> Without any code, put your finger on the smallest value. Then on the second smallest. How did you decide where to go next?

For the smallest, you go left until you can’t. From the 1, the next smallest is in its right branch, the 2. Then you’re finished with that whole side, and you go back up to the 3.

*Is k always reasonable?* Between 1 and the number of nodes. Good.

## Devise a plan

One plan is to collect all the values, sort them and take the k-th. *Have you used all the data?* Not at all. That works for any tree and ignores the one thing you were told.

In Validate Binary Search Tree there was a second solution, which read the tree as left branch, then node, then right branch. In a search tree that order gives you the values sorted. So read the tree in that order and stop at the k-th one.

We’d like to stop *properly*. If k is 1 in a tree of a million nodes, we shouldn’t read a million nodes.

> You go left, left, left to find the smallest. On the way you pass a lot of nodes that you’re not ready to count yet. When do you need them again, and in which order?

After the things to their left are finished, and the latest one you passed is needed first. Last passed, first needed. That’s a pile.

## Carry it out

```python
def kth_smallest(root, k):
    passed = []
    node = root
    while True:
        while node:
            passed.append(node)
            node = node.left
        node = passed.pop()
        k -= 1
        if k == 0:
            return node.val
        node = node.right
```

Go left as far as possible, putting each node on the pile. Take the top one off: that’s the next smallest. Count it. If it isn’t the one, everything between it and the next pile entry is in its right branch, so go there and repeat.

On the example with k = 3: pile up 3 and 1, take 1 (first), go right to 2, take 2 (second), it has no right branch, take 3 (third). Done. We never touched the 4.

## Look back

A tree with one node and k = 1 returns that node.

It takes O(h + k): down the left side once, then k values. The pile holds at most one path, O(h).

*What if somebody calls this again and again, while the tree keeps changing?* This is the natural follow-up. Let each node store how many nodes are in its left branch. Then you can navigate: if the left has 5 and you want the 3rd, go left. If you want the 6th, it’s this one. If you want the 9th, go right and look for the 3rd there. Each question takes O(h), and an insertion only updates the counts along one path. Database indexes that can jump to “page 40 of the results” quickly rely on counts like these.

**What people call it:** in-order traversal of a binary search tree.
