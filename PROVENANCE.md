# Project notes

NoLifeChatter contains a Twitch bot, offline archive tools and optional
persona experiments. The sample logs in `examples/` are synthetic.

The [browser demo](https://lacrimaeaware.github.io/nolifechatter-bot/#archive)
searches 122 fictional messages for a case-insensitive substring. It shows
both the matching message count and the share of each author's messages
containing that text.

The bot's [archive query](https://github.com/LacrimaeAware/nolifechatter-bot/blob/main/utils/chat_archive.py#L1823-L1848)
uses SQLite FTS5 to search for a phrase. It groups matching messages by
author, merges aliases and ranks authors by message count.

The code is available under the [MIT license](LICENSE). Python dependencies
are listed in `requirements.txt`. [Fine-tuning](docs/FINE_TUNING.md)
lists optional model and training dependencies. Those projects retain
their own licenses.

<small>AI tools assisted with the fictional chat example and its interactive visualization.</small>
