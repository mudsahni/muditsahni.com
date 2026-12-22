---
title: Remote Config and Feature Flags
group: 8
---

*“Design a system for switching features on and off without releasing new code. Every service and app in the company will use it.”*

## Understand the problem

*What is the unknown?* The answer to a small question, asked constantly: *is this on, for this person, right now?*

Ask:

- Who asks? Servers, web pages, phones? Someone’s phone can be offline for a week.
- How quickly must a change arrive? For a gradual release, a minute is fine. For “switch it off, it’s on fire”, seconds.
- What kinds of rules? On for everybody, for 5%, for staff, for India only?
- Are experiments part of it? Then we also have to record who saw what.
- Who’s allowed to change what?

> A page checks 50 flags, and we serve 100,000 pages a second. What does this tell you about where the answer has to be computed?

Five million answers a second. And if each took a network call, the page would be slow, and the whole company would stop whenever we did. So the answer is worked out *inside* the caller. Our servers just hand out the rules.

And the real condition, which nobody will say aloud: a tool that can change all of production in seconds can break all of production in seconds.

## Devise a plan

*Start small.* A file with settings, released together with the code. It’s safe and slow. Put the settings in a database that every service reads on every request? Quick to change, and now everything depends on that database. *Combine them.* Each service keeps the full set of rules in memory and answers by itself. In the background, something keeps the rules fresh.

> The network to the config service is cut. What should the services do?

Carry on with what they have. Old settings are nearly always better than none. A service that *starts* during the outage has nothing in memory, so keep a copy on disk as well, and for the very worst case give each flag a default in the code.

So this system can be completely down and nobody has to notice, except that you can’t change anything. Ask for this property in anything that everyone depends on.

**The 5%.** Roll a die on each request? Then the button appears and disappears as I reload. It should be random *between* people and steady *for* each person. Hash the person’s id together with the name of the flag, and you get a number from 0 to 99.99. Below 5 means on.

Raise it to 10, and the first 5% stay in while others join them. No one loses a feature they already had. And why include the flag’s name? Without it, the same unlucky 5% would be the guinea pigs for every experiment in the company.

## Carry it out

```flow
Engineer -> Admin: review, check, history -> Rules store
Rules store -(new version)-> Relays in each region
Relays in each region -(open connection)-> SDK inside each service -> isEnabled(), in memory
Relays in each region -(evaluated for this user)-> Phones and browsers
SDK inside each service -(who saw what)-> Event pipeline
```

The part that answers questions:

```python
from hashlib import sha256

def bucket(flag, user_id):
    digest = sha256(f"{flag}:{user_id}".encode()).hexdigest()
    return int(digest[:8], 16) % 10_000 / 100

def is_enabled(rules, flag, user, default=False):
    rule = rules.get(flag)
    if rule is None:
        return default
    if rule.get("killed"):
        return False
    if user["id"] in rule.get("always", ()):
        return True
    countries = rule.get("countries")
    if countries and user.get("country") not in countries:
        return False
    return bucket(flag, user["id"]) < rule.get("percent", 0)
```

Read the order, because it’s the policy. The emergency stop comes before everything, even before the list of people who always get it. Unknown flags give the default, so a typo or a missing rule can’t crash a page.

Every SDK in every language has to give the same answer for the same person. Write a file of examples with expected results and run it against each one. Otherwise, the website says yes and the server says no, for the same customer, and you’ll be a week finding it.

**Getting changes out.** The SDK keeps a connection open to a relay near it, and changes are pushed down as they happen. It also asks once a minute, “is 118 still the latest?”, in case a push went missing. Pushing is quick, asking is certain, so have both. Each version is a complete, numbered set. Nobody can end up with half of 117 and half of 118.

**Phones are different.** Don’t send them the rules, for the rules contain the names of features you haven’t announced. Work out the answers on our side and send only those. Keep the last answers on the phone and use them at the next start, so the app doesn’t wait or flicker. Remember too that an old app will be asking about old flags for years.

**Changing something safely** is what most people leave out. Treat a change like code: a second person looks at it, a machine checks it, it’s written down who did what. Then it goes out *in steps*, first to a few servers, then to one region, while something watches the error rate and stops it if necessary. Facebook’s [config system](https://blog.acolyer.org/2015/10/16/holistic-configuration-management-at-facebook/) works this way: the test phase takes around ten minutes, and after that, reaching hundreds of thousands of servers takes seconds.

But the emergency stop has to skip the queue. Turning something *off* gets a short path with fewer checks. Test that path regularly. You don’t want to find out during the fire that the tap’s rusted shut.

## Look back

- **The rules store is down.** Nothing changes, everything runs. That was the plan.
- **A relay is down.** SDKs go to the next one. After reconnecting they compare versions.
- **A bad rule is published.** The machine check should catch nonsense, and the steps should catch the rest. An SDK that receives something it can’t read keeps the last good version and complains loudly.
- **50,000 servers reconnect together.** Wait a random few seconds each, as in the chat system.
- **Two flags that are harmless alone, and harmful together.** You can’t test every combination. Keep the number of live flags low, and put “what changed in the last hour?” on the first page that opens in an incident. It’ll often be the answer.

**At ten times the load?** Evaluating costs the callers a few microseconds, and that scales with them. For us it’s more connections, so more relays. The set of rules gets bigger, so send each service only the flags it uses.

**Moving a company to it?** Wrap the old way and the new way behind one function. Compare answers for a while, then switch flag by flag. Begin with teams that have been burned by a bad release. They’ll do your advertising.

**What does it cost?** Very little to run. The real cost is hidden in everyone else’s code: an old flag is an `if` that nobody dares to remove. Give every flag an owner and an end date when it’s created, and nag them when it’s past. A flag that’s been on for everyone for three months is just complicated code.

*Look back.* Sending the rules to the callers made it fast. It also made it harmless when it breaks. We only set out to get the first one.
