import { Component } from 'react';
import { Button } from './Button';
import { Alert } from './States';

/** React only supports error boundaries as classes. Catches render errors and failed page downloads. */
export class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Alert type="error" action={<Button variant="link" onClick={() => window.location.reload()}>Reload</Button>}>
        This page could not be displayed. Reload to try again.
      </Alert>
    );
  }
}
