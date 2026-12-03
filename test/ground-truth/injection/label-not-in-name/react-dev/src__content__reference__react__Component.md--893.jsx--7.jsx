class Button extends Component {
  static defaultProps = {
    color: 'blue'
  };

  render() {
    return <button aria-label="Untitled control" className={this.props.color}>click me</button>;
  }
}
