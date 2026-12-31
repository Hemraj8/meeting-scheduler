import type { FormState } from '@/lib/form';
import { FormMessage } from './form-message';
import { Icon } from './icon';
import { SubmitButton } from './submit-button';

type Props = {
  /** The form this bar saves. It sits outside of it, so it can stay in view. */
  formId: string;
  state: FormState;
  /** What is wrong with the hours right now, before the server has seen them. */
  problem?: string;
  isChanged: boolean;
  isPending: boolean;
  onDiscard: () => void;
};

export function SaveBar({ formId, state, problem, isChanged, isPending, onDiscard }: Props) {
  const error = isChanged ? (problem ?? state.error) : undefined;

  let look = 'save-bar';
  if (isChanged) look += ' is-changed';
  else if (!state.success) look += ' is-idle';

  return (
    <div className={look}>
      {error ? (
        <FormMessage state={{ error }} />
      ) : (
        <p role="status" className="save-status">
          {!isChanged && <Icon name="check" />}
          {isChanged ? 'You have unsaved changes.' : (state.success ?? 'Everything is saved.')}
        </p>
      )}
      <div className="button-row">
        <SubmitButton form={formId} isPending={isPending}>
          Save changes
        </SubmitButton>
        {isChanged && (
          <button type="button" className="button-quiet" onClick={onDiscard}>
            Undo all
          </button>
        )}
      </div>
    </div>
  );
}
