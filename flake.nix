{
  description = "ikona-style: Ikona-style internal gear pairs and phased multi-plate reducers";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-25.11";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs = { self, nixpkgs, flake-utils }:
    flake-utils.lib.eachDefaultSystem (system:
      let
        pkgs = nixpkgs.legacyPackages.${system};

        # scripts/exact-overlap.py (exact polygon intersection) and any plotting
        pythonEnv = pkgs.python3.withPackages (ps: with ps; [ numpy shapely matplotlib ]);

        # The library, tests and demo need only Node (no npm dependencies).  scripts/render.mjs
        # screenshots with headless Chrome: $CHROME, else google-chrome (nixpkgs' chromium on Linux).
        commonInputs = with pkgs; [
          nodejs_22
          pythonEnv
          git
          gnumake
          bash
          cacert
        ] ++ pkgs.lib.optionals pkgs.stdenv.isLinux [ pkgs.chromium ];

        # org-mode -> PDF / text renders of README-*.org (make docs): batch Emacs + LaTeX.
        texEnv = pkgs.texlive.combine {
          inherit (pkgs.texlive) scheme-medium wrapfig capt-of ulem amsmath hyperref;
        };
        docInputs = [ pkgs.emacs-nox texEnv ];
        # The Darwin package exposes the CLI inside its app bundle.
        openscadCli = if pkgs.stdenv.isDarwin then pkgs.writeShellScriptBin "openscad" ''
          exec ${pkgs.openscad}/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD "$@"
        '' else pkgs.openscad;
        # OpenSCAD exports the STLs; headless Chrome renders the figures (make print-render).
        printInputs = [ pkgs.nodejs_22 pkgs.gnumake pkgs.bash openscadCli ]
          ++ pkgs.lib.optionals pkgs.stdenv.isLinux [ pkgs.chromium ];

        shellHook = ''
          ${pkgs.lib.optionalString pkgs.stdenv.isLinux ''export CHROME="''${CHROME:-chromium}"''}
          echo "ikona-style development environment"
          printf "  %-8s %s\n" node   "$(node --version)"
          printf "  %-8s %s\n" python "$(python3 --version)"
          command -v emacs >/dev/null && printf "  %-8s %s\n" emacs "$(emacs --version | head -1)"
          echo ""
          echo "  make test | make verify | make demo | make docs (make nix-docs)"
          echo "  make nix-print-stl | make nix-print-render"
        '';
      in {
        # Default: Node + Python.  `docs`: adds Emacs and LaTeX (large); `make nix-docs` uses it.
        devShells.default = pkgs.mkShell { buildInputs = commonInputs; inherit shellHook; };
        devShells.docs = pkgs.mkShell { buildInputs = commonInputs ++ docInputs; inherit shellHook; };
        devShells.print = pkgs.mkShell {
          buildInputs = printInputs;
          shellHook = pkgs.lib.optionalString pkgs.stdenv.isLinux ''export CHROME="''${CHROME:-chromium}"'';
        };
      });
}
