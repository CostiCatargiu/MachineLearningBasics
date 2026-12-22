"use client";

import { Component } from "react";
import type { ReactNode } from "react";

/** Shows the fallback instead of a demo that throws while it renders, so the rest of the page keeps working. */
export class DemoBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
