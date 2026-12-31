import { Component, type ReactNode } from 'react'

/** Shows the flat version if a 3D scene fails while it is running. */
export class Guard extends Component<{ flat: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  override render() {
    return this.state.failed ? <>{this.props.flat}<p className="small muted fell-back">The 3D view stopped working, so you are seeing the flat version.</p></> : this.props.children
  }
}
