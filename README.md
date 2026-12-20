# How does Claude's AI writing watermark work?

by [Vihar Modugula](https://www.vihar.cc)

There's a statistical watermark hiding in AI text, and nothing extra gets added to the
text itself. This explorable shows how it works. The AI gets nudged toward green-list
words when the options are equal, a detector counts those words over a long text, and
paraphrasing breaks the pattern.

It's a simulation, so the lists here use a toy hash function, not Anthropic's real
secret key. The core idea is the same though.
