import { addComment } from './actions.js';

function CommentForm() {
  return (
    <form action={addComment}>
      <textarea name="comment" />
      <button aria-label="Untitled control" type="submit">Comment</button>
    </form>
  );
}
