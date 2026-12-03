// UsernameForm.js
'use client';

import { useActionState } from 'react';
import requestUsername from './requestUsername';

function UsernameForm() {
  const [state, action] = useActionState(requestUsername, null, 'n/a');

  return (
    <>
      <form action={action}>
        <input type="text" name="username" />
        <button aria-label="Untitled control" type="submit">Request</button>
      </form>
      <p>Last submission request returned: {state}</p>
    </>
  );
}
