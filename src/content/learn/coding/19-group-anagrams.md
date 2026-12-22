---
title: Group Anagrams
group: 4
level: Medium
link: https://leetcode.com/problems/group-anagrams/
---

You’re given a list of lowercase words. Put the words that are rearrangements of each other into the same group, and return the groups in any order.

```text
["eat", "tea", "tan", "ate", "nat", "bat"]
→  [["eat","tea","ate"], ["tan","nat"], ["bat"]]
```

## Understand the problem

*What’s wanted?* A list of groups. Each word lands in exactly one, and a word with no friends gets a group of its own.

*Do you know a related problem?* Valid Anagram compared two words. Now there’s a crowd.

> With 1,000 words, how many comparisons would you make if you checked each word against every other? Is there anything wasteful about that?

About half a million. And it’s wasteful because once you know that “eat” matches “tea”, you shouldn’t need to compare “ate” with both.

## Devise a plan

How does a post office sort letters? Nobody compares one letter with another. Each has a postcode, and it goes into the pigeonhole with that code. Two letters end up together without ever having met.

So we need a postcode for words. It has to be the same for any two anagrams and different for any two words that aren’t. What do “eat”, “tea” and “ate” have in common that no other word shares?

Their letters, once you ignore the order. And the easiest way to ignore an order is to impose a standard one. Sort the letters. All three become “aet”.

> What’s the postcode for “tan” and “nat”? Could a word with different letters ever get the same one?

Never. Same sorted letters means same letters.

## Carry it out

```python
from collections import defaultdict

def group_anagrams(words):
    pigeonholes = defaultdict(list)
    for word in words:
        code = "".join(sorted(word))
        pigeonholes[code].append(word)
    return list(pigeonholes.values())
```

`defaultdict(list)` puts an empty list in a pigeonhole the first time somebody uses it, which saves you an `if`.

`sorted` returns a list of characters. Dictionary keys can’t be lists, because a key that could change after filing would be impossible to find again. Joining it back into a string solves that.

## Look back

One empty string? Its code is empty, and it gets a group of its own. Fine.

For n words of length up to k, we sort each: O(n · k log k). Memory O(n · k).

*Can you improve it?* If the words are long, counting letters beats sorting them. The code becomes a tuple of 26 counts, and the time drops to O(n · k):

```python
def letter_code(word):
    counts = [0] * 26
    for ch in word:
        counts[ord(ch) - ord("a")] += 1
    return tuple(counts)
```

For words of normal length the sorted version is just as good and easier on the eyes. Mention the other and move on.

The post office trick travels well. Give every item a label made only from the things that matter, drop it in the matching hole, and you never have to compare two items at all.

**What people call it:** hash map with a canonical key.
