---
title: Search Autocomplete
group: 6
---

*“As someone types in the search box, show the five most popular searches that begin with what they’ve typed.”*

## Understand the problem

*What is the unknown?* Five phrases for a prefix.

*What’s the condition?* It’s hidden in “as someone types”. A new list for each letter, before the next letter comes. People type a letter every 200 milliseconds or so, and the answer has to travel there and back. So you’ve got maybe 100 ms in total, and a few for the lookup itself.

Ask:

- Popular over what time? Ever, or this week?
- How quickly must something new appear? If there’s an earthquake now, is tomorrow all right?
- Only from the beginning of the phrase, or from any word in it?
- Correct spelling mistakes? Personal suggestions? (Try to keep these for later.)
- Is there anything we must *never* suggest?

> Which of those did you not expect? Imagine the front page of a newspaper with a screenshot of your search box.

It’s the last. The machine will complete a person’s name with whatever people type about them.

Numbers: 5 billion searches a day, about 58,000 a second. If each one sends six requests as it’s typed, that’s 350,000 a second. The data changes slowly, and the reading never stops.

## Devise a plan

*Try the plain plan.* A table of phrases with counts. `WHERE phrase LIKE 'din%' ORDER BY count DESC LIMIT 5`. For “dinosaur” it’s fine. For “d” it finds millions of rows and sorts them, 350,000 times a second.

*What’s being repeated?* The answer for “d” is the same for everybody, all day. We work it out again for each visitor.

So work it out in advance. For each prefix, store its five best, ready to serve. Reading becomes one lookup.

> How many prefixes are there? If there are 100 million phrases of about 20 letters each, is it madness to store a list for every prefix?

At most 2 billion, and in truth far fewer, since phrases share their beginnings. Prefixes that only one or two people have ever typed needn’t be stored at all. Not madness, just a decent amount of memory.

The usual picture is a tree. The root is empty, each branch adds a letter, and “din” is found by walking d, i, n. Store the five best at each node. The tree’s called a trie. Whether you keep it as a tree in memory or as a flat table from prefix to list is a detail. The idea is the same: *do the work when the data changes, and not when somebody asks.* You know this from the news feed, where the letterboxes were filled in advance.

Now the other half. Should we update the tree with each search? 58,000 updates a second into something that has to answer 350,000 questions. And would it matter? One search for “dinner recipes” isn’t going to change the top five. So don’t. Collect the searches, count them on the side, build a fresh tree every so often, and swap it in.

## Carry it out

```flow
Search box -> CDN / edge cache -(miss)-> Suggest service (tree in memory)
Searches -> Log -> Count by phrase -> Build tree -> Filter -> Suggest service (tree in memory)
Searches -(last few minutes)-> Trending -> Suggest service (tree in memory)
```

**Building** is pleasantly short:

```python
def build(counts, blocked=(), keep=5, longest=20):
    best = {}
    for phrase, count in sorted(counts.items(), key=lambda item: (-item[1], item[0])):
        if phrase in blocked:
            continue
        for end in range(1, min(len(phrase), longest) + 1):
            top = best.setdefault(phrase[:end], [])
            if len(top) < keep:
                top.append(phrase)
    return best
```

We go through the phrases from the most popular to the least. So the first five to reach a prefix are its best five, and the later ones find it full. No sorting at each node.

Look at where the blocklist is: *before* the lists are filled. If you filter when serving, a prefix whose five best are all blocked shows nothing. Filter when building and the next five move up. Keep a second, small filter in the serving path as well, for the thing that has to vanish in the next minute.

**Serving.** Each server holds the whole tree in memory, or a slice of it. New trees are built elsewhere, checked, loaded beside the old one, and swapped with a single pointer. If the new one’s bad, swap back.

**In the browser**, half the savings are free. Wait until the person pauses for 50 ms or so before asking. Remember earlier answers, so that backspace costs nothing. And drop answers that come back in the wrong order: if “di” arrives after “din”, throw it away. That bug is in more products than you’d think.

**Caching.** Popular prefixes are asked for constantly. There are only 26 single letters. An answer that’s an hour old is fine, so let the edge keep it. Most requests will never reach you.

**The earthquake.** The big tree is rebuilt daily or hourly. For news, keep a small separate count of the last few minutes and look for phrases that are far above *their own* normal level. Mix a few in when serving. Two simple parts, one slow and complete, one quick and rough. You’ve seen that pair in ad clicks.

## Look back

- **A server dies.** The others have the same tree. Send the traffic there.
- **The build fails.** Yesterday’s tree continues, and hardly anyone notices. Raise an alarm if it’s more than a day old.
- **A build succeeds and is wrong.** Compare it with the last before swapping. If half of the top phrases have changed overnight, stop and ask a person.
- **Somebody tries to push their own phrase up.** Count people, not searches. And ask for a minimum number of different people before a phrase can be suggested. This protects privacy too: something typed by one person might be their address.
- **Everything’s slow.** Show nothing. The search box works without suggestions. A feature that’s allowed to fail quietly should.

**At ten times the load?** The edge takes most of it. If the tree outgrows one machine, split it by prefix. Don’t split evenly by first letter, though: many more things start with S than with X. Split by measured traffic.

**“Can it be personal?”** Keep the shared tree. Send your own recent searches from your device and mix them in at the end. One tree per person would be a very expensive way to get the same effect.

**What does it cost?** Memory per server × servers × regions. Drop rare prefixes and cap the length at 20 letters. Nobody types 20 letters and then waits for help.

*What was the key question?* “How often does the answer change, compared with how often it’s asked?” When the difference is that large, prepare the answers.
