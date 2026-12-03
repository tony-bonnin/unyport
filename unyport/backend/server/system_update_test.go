package server

import (
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
)

func TestTrustedUpdateHelper(t *testing.T) {
	helper := filepath.Join(t.TempDir(), "unyport-update")
	if err := os.WriteFile(helper, []byte("#!/bin/sh\nexit 0\n"), 0755); err != nil {
		t.Fatal(err)
	}
	t.Setenv("UNYPORT_UPDATE_HELPER", helper)
	if got, ok := trustedUpdateHelper(); !ok || got != helper {
		t.Fatalf("trustedUpdateHelper() = %q, %v; want %q, true", got, ok, helper)
	}

	if err := os.Chmod(helper, 0775); err != nil {
		t.Fatal(err)
	}
	if _, ok := trustedUpdateHelper(); ok {
		t.Fatal("group-writable update helper must be rejected")
	}
}

func TestSystemUpdateStatusDisabledWithoutHelper(t *testing.T) {
	t.Setenv("UNYPORT_UPDATE_HELPER", "")
	recorder := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodGet, "/api/system/update", nil)
	systemUpdateHandler(slog.New(slog.NewTextHandler(io.Discard, nil))).ServeHTTP(recorder, request)
	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d; want %d", recorder.Code, http.StatusOK)
	}
	var response struct {
		Enabled bool `json:"enabled"`
	}
	if err := json.NewDecoder(recorder.Body).Decode(&response); err != nil {
		t.Fatal(err)
	}
	if response.Enabled {
		t.Fatal("automatic update must be disabled without a trusted helper")
	}
}
