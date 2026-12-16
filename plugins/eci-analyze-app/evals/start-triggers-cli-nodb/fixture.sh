#!/usr/bin/env bash
set -euo pipefail
# Tiny sample repository used by the eci-analyze-app evals: a Go command-line tool with no database,
# no web or desktop UI and no network calls. It reads log lines on stdin or from files and writes tidied lines.
# Standard library only (nothing to download). Fake data only.
mkdir -p internal/tidy testdata
cat > go.mod <<'J'
module example.com/logtidy

go 1.22
J
cat > README.md <<'J'
# logtidy
A small command-line tool that tidies log files: trims whitespace, drops blank and duplicate lines,
and keeps only lines at or above a chosen level.

Build: `go build ./...`. Test: `go test ./...`.

Usage:

    logtidy [-level warn] [-dedupe=true] [file ...]    # reads stdin when no file is given

No database, no server, no user interface: input is text, output is text on stdout.
J
cat > main.go <<'J'
package main

import (
	"bufio"
	"flag"
	"fmt"
	"io"
	"os"

	"example.com/logtidy/internal/tidy"
)

func main() {
	level := flag.String("level", "info", "lowest level to keep: debug, info, warn, error")
	dedupe := flag.Bool("dedupe", true, "drop repeated identical lines")
	flag.Parse()

	min, err := tidy.ParseLevel(*level)
	if err != nil {
		fmt.Fprintln(os.Stderr, "logtidy:", err)
		os.Exit(2)
	}
	opts := tidy.Options{MinLevel: min, Dedupe: *dedupe}

	inputs := []io.Reader{os.Stdin}
	if flag.NArg() > 0 {
		inputs = nil
		for _, name := range flag.Args() {
			f, err := os.Open(name)
			if err != nil {
				fmt.Fprintln(os.Stderr, "logtidy:", err)
				os.Exit(1)
			}
			defer f.Close()
			inputs = append(inputs, f)
		}
	}

	out := bufio.NewWriter(os.Stdout)
	defer out.Flush()
	if err := tidy.Run(io.MultiReader(inputs...), out, opts); err != nil {
		fmt.Fprintln(os.Stderr, "logtidy:", err)
		os.Exit(1)
	}
}
J
cat > internal/tidy/level.go <<'J'
package tidy

import (
	"fmt"
	"strings"
)

// Level is the severity of a log line.
type Level int

const (
	Debug Level = iota
	Info
	Warn
	Error
)

// ParseLevel turns a level name into a Level.
func ParseLevel(s string) (Level, error) {
	switch strings.ToLower(strings.TrimSpace(s)) {
	case "debug":
		return Debug, nil
	case "info", "":
		return Info, nil
	case "warn", "warning":
		return Warn, nil
	case "error":
		return Error, nil
	}
	return Info, fmt.Errorf("unknown level %q", s)
}

// LevelOf finds the level of a line from a bracketed tag such as "[WARN]"; untagged lines count as Info.
func LevelOf(line string) Level {
	u := strings.ToUpper(line)
	switch {
	case strings.Contains(u, "[ERROR]"):
		return Error
	case strings.Contains(u, "[WARN]"):
		return Warn
	case strings.Contains(u, "[DEBUG]"):
		return Debug
	}
	return Info
}
J
cat > internal/tidy/tidy.go <<'J'
package tidy

import (
	"bufio"
	"io"
	"strings"
)

// Options controls what Run keeps.
type Options struct {
	MinLevel Level
	Dedupe   bool
}

// Run reads lines from r, tidies them and writes the kept lines to w.
func Run(r io.Reader, w io.Writer, o Options) error {
	sc := bufio.NewScanner(r)
	seen := map[string]bool{}
	for sc.Scan() {
		line := strings.TrimSpace(sc.Text())
		if line == "" || LevelOf(line) < o.MinLevel {
			continue
		}
		if o.Dedupe {
			if seen[line] {
				continue
			}
			seen[line] = true
		}
		if _, err := io.WriteString(w, line+"\n"); err != nil {
			return err
		}
	}
	return sc.Err()
}
J
cat > internal/tidy/tidy_test.go <<'J'
package tidy

import (
	"bytes"
	"strings"
	"testing"
)

func TestRunKeepsWarnAndAbove(t *testing.T) {
	in := "  [INFO] started\n\n[WARN] disk 91%\n[WARN] disk 91%\n[ERROR] write failed\n"
	var out bytes.Buffer
	if err := Run(strings.NewReader(in), &out, Options{MinLevel: Warn, Dedupe: true}); err != nil {
		t.Fatal(err)
	}
	want := "[WARN] disk 91%\n[ERROR] write failed\n"
	if out.String() != want {
		t.Fatalf("got %q, want %q", out.String(), want)
	}
}

func TestParseLevelRejectsUnknown(t *testing.T) {
	if _, err := ParseLevel("loud"); err == nil {
		t.Fatal("expected an error")
	}
}
J
cat > testdata/sample.log <<'J'
2026-01-05T10:00:00Z [INFO] logtidy sample started
2026-01-05T10:00:01Z [DEBUG] reading input

2026-01-05T10:00:02Z [WARN] line too long, truncated
2026-01-05T10:00:02Z [WARN] line too long, truncated
2026-01-05T10:00:03Z [ERROR] could not open archive.log
J
git init -q && git add -A && git -c user.name=eval -c user.email=eval@example.com commit -qm "logtidy cli"
