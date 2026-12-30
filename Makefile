SHELL		= /bin/bash

# Any target may be run in the flake.nix devShell, eg.
#
#     make nix-test          # default shell: Node + Python
#     make nix-docs          # the `docs` shell (Emacs + LaTeX) is used for doc targets
#     make nix-print-stl     # the `print` shell is used for print targets
#     make TARGET=docs nix-verify
#
NIX_OPTS	?= # eg. -i (--ignore-environment, ie. a "pure" shell)
PORT		?= 8080
OPENSCAD	?= openscad
PRINT_OUT	?= out
PRINT_PAGE	= PAGE=hub-print.html node scripts/render-hub.mjs

# org-mode documents rendered to PDF and text (into docs/, via each #+EXPORT_FILE_NAME)
DOCS		= README-derivation README-servo README-servo-througbore README-print-hub

.PHONY: all help test verify data render demo docs print-servo print-scad print-stl print-render clean nix-% FORCE

all:		test

help:
	@echo "make test       unit tests (node, no dependencies)"
	@echo "make verify     full-revolution interference / contact report -> out/verify.txt"
	@echo "make data       regenerate data/*.json (continuity, wall clearance, exact overlap)"
	@echo "make render     README figures -> out/*.png (headless Chrome: CHROME=...)"
	@echo "make print-servo  four-crank servo study, OpenSCAD, BOM and STLs"
	@echo "make print-scad   OpenSCAD single- and dual-plate kits and BOMs -> $(PRINT_OUT)/print-{single,dual}/"
	@echo "make print-stl    the same, with an STL of each printed part (OpenSCAD)"
	@echo "make print-render README-print-hub.org figures from hub-print.html -> out/print-hub-*.png (CHROME=...)"
	@echo "make demo       serve the demo at http://localhost:$(PORT)/"
	@echo "make docs       render $(DOCS:=.org) -> docs/*.{pdf,txt} (Emacs + LaTeX)"
	@echo "make nix-<target>  run any target inside the flake's devShell"

test:
	npm test

verify:
	@mkdir -p out
	node scripts/verify.mjs | tee out/verify.txt

data:
	@mkdir -p data
	node scripts/root-continuity.mjs
	node scripts/wall-clearance.mjs > data/derived-wall-clearance.json
	OUTLINES=$(CURDIR)/data/.outlines.json node scripts/dump-derived.mjs
	OUTLINES=$(CURDIR)/data/.outlines.json python3 scripts/exact-overlap.py
	rm -f data/.outlines.json

render:
	@mkdir -p out
	node scripts/render.mjs derived-20-19 '{"ringTeeth":20,"pinionTeeth":19}' 0.3
	node scripts/render.mjs derived-80-78 '{"ringTeeth":80,"pinionTeeth":78}' 0 arc
	for d in 1 2 3 4; do node scripts/render.mjs derived-60-d$$d "{\"ringTeeth\":60,\"toothDifference\":$$d}" 0 arc; done
	node scripts/render-plates.mjs 41/40 3 6
	node scripts/render-plates.mjs 21/19 2 6
	node scripts/socket-closeup.mjs 80/78 socket out/derived-socket.svg
	node scripts/socket-closeup.mjs 20/19 root out/derived-pinion-root.svg
	node scripts/render-hub.mjs

demo:
	python3 -m http.server $(PORT)

print-servo:
	OPENSCAD="$(OPENSCAD)" node scripts/export-hub.mjs servo "$(PRINT_OUT)/print-servo" --stl

print-scad:
	node scripts/export-hub.mjs 1 "$(PRINT_OUT)/print-single"
	node scripts/export-hub.mjs 2 "$(PRINT_OUT)/print-dual"

print-stl:
	OPENSCAD="$(OPENSCAD)" node scripts/export-hub.mjs 1 "$(PRINT_OUT)/print-single" --stl
	OPENSCAD="$(OPENSCAD)" node scripts/export-hub.mjs 2 "$(PRINT_OUT)/print-dual" --stl

print-render:
	$(PRINT_PAGE) joint-exploded 'servo&figure&paused&t=0.4&explode=0.83&cut=quarter&zoom=0.96' 960 1080
	$(PRINT_PAGE) tray-exploded 'figure&paused&t=7&explode=1&plates=2&zoom=1.02' 960 1080
	$(PRINT_PAGE) joint 'servo&figure&paused&t=0.4&explode=0.3&cut=quarter&zoom=1.12' 1200 1050
	$(PRINT_PAGE) print-hub-single 'figure&paused&t=7&explode=0&plates=1&zoom=0.95' 1300 950
	$(PRINT_PAGE) print-hub-exploded 'figure&paused&t=7&explode=1&plates=2&zoom=1.05' 1000 1400
	$(PRINT_PAGE) print-hub-section 'figure&paused&t=7&explode=0&plates=2&cut=quarter&zoom=1.2' 1300 1000

# Batch Emacs export of an org document to UTF-8 text and PDF (as in the alberta-buck documents).
DOC_RENDER_EVAL	= (progn							\
		    (require (quote ox-ascii)) (require (quote ox-latex))	\
		    (setq org-ascii-charset (quote utf-8))			\
		    (setq org-latex-tables-centered nil)			\
		    (org-ascii-export-to-ascii)					\
		    (org-latex-export-to-pdf))

docs:		$(DOCS:%=doc-%)

doc-%:		%.org
	@mkdir -p docs
	emacs --batch $< --eval '$(DOC_RENDER_EVAL)'

clean:
	rm -rf _site docs/*.tex docs/*.aux docs/*.log docs/*.out docs/*.toc

# Enter the Nix devShell and re-invoke make with the remaining target.  Doc targets use the
# `docs` shell (Emacs + LaTeX); others the default, unless TARGET=... names one.
nix-doc%:
	nix develop .#docs $(NIX_OPTS) --command $(MAKE) doc$*

nix-print-%:
	nix develop .#print $(NIX_OPTS) --command $(MAKE) print-$*

nix-%:
	@if [ -n "$(TARGET)" ]; then \
		nix develop .#$(TARGET) $(NIX_OPTS) --command $(MAKE) $*; \
	else \
		nix develop $(NIX_OPTS) --command $(MAKE) $*; \
	fi
