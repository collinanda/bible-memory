# Bible Memory

## Phone preview

1. Open or resume the [preview Codespace](https://codespaces.new/collinanda/bible-memory/tree/mobile-preview?quickstart=1).
2. In **Ports**, copy the forwarded address for **Bible Memory Preview** (port 8000).
3. Open that address on your phone while signed into the same GitHub account. The port is private by default. Resume the Codespace when it stops after inactivity.

To load changes pushed to this branch, run `git pull --ff-only` in the Codespace and refresh the same address on your phone.

## Local preview

Run `python3 -m http.server 8000 --directory public` from the repository root and open [localhost:8000](http://localhost:8000).
