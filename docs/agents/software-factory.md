# The software factory

Four GitHub workflows hand issues and pull requests to Claude Code, each through a
[Sandcastle](https://github.com/mattpocock/sandcastle) script under `.sandcastle/agent-workflows/`.
A label starts each one:

| Label                  | On           | Workflow                   | What it does                                                                                      |
| ---------------------- | ------------ | -------------------------- | ------------------------------------------------------------------------------------------------- |
| `agent:explore`        | issues       | `agent-explore.yml`        | Comments findings on a batch, closes duplicates, adds `agent:implement` or `needs-a-human`.       |
| `agent:implement`      | an issue     | `agent-implement.yml`      | Builds the issue, opens a draft PR and adds `agent:review` to it.                                 |
| `agent:review`         | a PR         | `agent-review.yml`         | Reviews against `CODING_STANDARDS.md` and the issue it closes, commits fixes, marks the PR ready. |
| `agent:implement-spec` | a spec issue | `agent-implement-spec.yml` | Cuts the spec into `spec:<n>` tickets, then builds them one by one, each into a draft PR.         |

The usual path is `agent:explore`. An easy call then runs through implement and review on its own
and waits for you at the merge; anything else gets `needs-a-human`, so read the comment, settle it,
then label `agent:implement`. The factory sets `agent:in-progress` while it runs and `agent:blocked`
when a run fails. Re-add the trigger label to retry. Each workflow's header comment explains its design and its token handling.

## One-time setup

1. **`CLAUDE_CODE_OAUTH_TOKEN`** repository secret. Create it with `claude setup-token`. To bill the
   API instead, see `.sandcastle/agent-workflows/shared/common.ts`.
2. **`FACTORY_PAT`** repository secret: a fine-grained personal access token on this repository
   only, with Issues, Pull requests, Contents, Workflows and Actions set to read and write. The
   built-in `GITHUB_TOKEN` can't open PRs or start a workflow with a label, so every GitHub call
   goes through this token.
3. **The trigger labels.** Workflows create every other label themselves:

   ```bash
   gh label create "agent:explore" --color 5319E7 --description "The factory explores this ticket"
   gh label create "agent:implement" --color 5319E7 --description "Hand this issue to the implementer agent"
   gh label create "agent:review" --color 5319E7 --description "Ask the review workflow to read this pull request"
   gh label create "agent:implement-spec" --color 5319E7 --description "Work this spec through the implement-spec queue"
   ```

`agent-implement-spec.yml` also runs on a 15-minute cron. With no open issue labelled
`agent:implement-spec` it stops after one cheap `gh` call.

## Changing an agent

The prompts are the `.md` files next to each script. Every agent uses the model set in
`shared/common.ts`. The agents run unsandboxed on the Actions runner (`noSandbox()`), so the real
defence is that only collaborators can apply the labels and only collaborators' comments reach an
agent.
