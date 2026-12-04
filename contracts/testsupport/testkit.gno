// Package testkit supplies local-only assertions; it is never a production import.
package testkit

import (
	"crypto/bech32"
	"crypto/sha256"
)

func TestAddress(label string) address {
	hash := sha256.Sum256([]byte(label))
	encoded, err := bech32.EncodeFromBase256("g", hash[:20])
	if err != nil {
		panic(err)
	}
	return address(encoded)
}

type Tester interface {
	Helper()
	Fatal(args ...any)
}

func True(t Tester, value bool) {
	t.Helper()
	if !value {
		t.Fatal("expected true")
	}
}
func False(t Tester, value bool) {
	t.Helper()
	if value {
		t.Fatal("expected false")
	}
}
func NotEqual(t Tester, left, right any) {
	t.Helper()
	if left == right {
		t.Fatal("values must differ")
	}
}
func AbortsWithMessage(t Tester, _ realm, expected string, fn func()) {
	t.Helper()
	actual := revive(fn)
	if actual == nil {
		t.Fatal("expected an abort", expected)
	}
	if actual != expected {
		t.Fatal("unexpected abort", actual, "expected", expected)
	}
}
