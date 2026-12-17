# Public bibliography workflow

Keep the full Zotero / Better BibTeX attachment-bearing export outside this
public repository. The two tracked BibTeX files are publication copies, not
the private source. Attachment fields are not citation metadata and can expose
local paths or filenames.

From the repository root, after refreshing the private export:

```sh
node scripts/sanitize-bib.mjs --from "/path/to/private-library.bib"
node scripts/sanitize-bib.mjs --check
```

Review the bibliography diff before committing. Both publication copies retain
the same citation keys and all non-attachment fields. Keep local attachment
resolution in Zotero or point the note generator's `BIB` variable at the
private export if necessary.

The GitHub check rejects attachment-bearing publication copies, but checks on
GitHub occur **after a push**. Do not commit or push a raw export even if CI is
enabled. These changes do not erase paths from old commits.
