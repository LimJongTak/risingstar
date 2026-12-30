#!/usr/bin/env bash
# Cloud Shell: run from a clean clone of LimJongTak/risingstar on main.
set -euo pipefail
set +x
R=LimJongTak/risingstar
P=risingstar-43d12
W=firebase-production.yml
export GH_REPO=$R
[[ $(git branch --show-current) == main && $(git remote get-url origin) =~ ^https://github.com/LimJongTak/risingstar(\.git)?$ ]] || exit 1
head_sha(){ gh api "repos/$R/commits/main" --jq .sha; }
[[ $(git rev-parse HEAD) == $(head_sha) ]] || { echo 'Update main first'; exit 1; }
[[ -z $(git status --porcelain --untracked-files=no) ]] || exit 1
if [[ ! -f public/gear72.jpg ]]; then
  node scripts/gear-atlas.mjs "${1:-$HOME/gear72.jpg}"
  git add -f public/gear72.jpg
  git -c user.name="$(gh api user --jq .login)" -c user.email="$(gh api user --jq .id)+$(gh api user --jq .login)@users.noreply.github.com" commit -m 'Register verified 72-item equipment atlas' -- public/gear72.jpg
  git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push origin HEAD:main
fi
node scripts/gear-atlas.mjs
G(){ gcloud "$@" --project="$P"; }
N=$(G projects describe "$P" --format='value(projectNumber)')
ID=$(gh api repos/$R --jq .id)
[[ $N =~ ^[0-9]+$ && $ID =~ ^[0-9]+$ ]] || exit 1
POOL=rs-prod-$ID
SA=rs-deploy@$P.iam.gserviceaccount.com
PROVIDER=projects/$N/locations/global/workloadIdentityPools/$POOL/providers/github
COND="assertion.repository_id=='$ID' && assertion.repository_owner_id=='39991534' && assertion.ref=='refs/heads/main' && assertion.workflow_ref=='$R/.github/workflows/$W@refs/heads/main' && assertion.environment=='production' && assertion.event_name=='workflow_dispatch'"
echo "Project $P: create dedicated OIDC provider, deploy identity and scoped bindings. No JSON keys."
roles=(cloudfunctions.developer firebasehosting.admin firebaserules.admin firebase.viewer datastore.viewer monitoring.viewer serviceusage.serviceUsageConsumer)
printf 'Project roles: %s\n' "${roles[@]}"
echo "Also bind serviceAccountUser only on $N-compute@developer.gserviceaccount.com. Review its privileges before continuing."
read -rp 'Type project ID to confirm IAM setup: ' ok; [[ $ok == "$P" ]] || exit 1
G services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com
G iam service-accounts describe "$SA" >/dev/null 2>&1 || G iam service-accounts create rs-deploy
pool(){ G iam workload-identity-pools "$@" --location=global; }
provider(){ pool providers "$@" --workload-identity-pool="$POOL"; }
pool describe "$POOL" >/dev/null 2>&1 || pool create "$POOL"
if ! provider describe github >/dev/null 2>&1; then
 provider create-oidc github --issuer-uri=https://token.actions.githubusercontent.com --attribute-mapping='google.subject=assertion.sub,attribute.repository_id=assertion.repository_id' --attribute-condition="$COND"
fi
[[ $(provider list --format='value(name)') == "$PROVIDER" ]] || exit 1
provider describe github --format=json | jq -e --arg c "$COND" '.attributeCondition==$c and .oidc.issuerUri=="https://token.actions.githubusercontent.com" and .attributeMapping["attribute.repository_id"]=="assertion.repository_id"' >/dev/null
G iam service-accounts add-iam-policy-binding "$SA" --role=roles/iam.workloadIdentityUser --member="principalSet://iam.googleapis.com/projects/$N/locations/global/workloadIdentityPools/$POOL/attribute.repository_id/$ID" >/dev/null
for role in "${roles[@]}"; do G projects add-iam-policy-binding "$P" --member="serviceAccount:$SA" --role="roles/$role" --condition=None >/dev/null; done
G iam service-accounts add-iam-policy-binding "$N-compute@developer.gserviceaccount.com" --role=roles/iam.serviceAccountUser --member="serviceAccount:$SA" >/dev/null
gh variable set GCP_WIF_PROVIDER --body "$PROVIDER"
gh variable set GCP_DEPLOY_SERVICE_ACCOUNT --body "$SA"
read -rsp 'Firebase Web API key (hidden): ' key; echo
[[ $key =~ ^AIza[0-9A-Za-z_-]{35}$ ]] || exit 1
printf %s "$key" | gh secret set VITE_FIREBASE_API_KEY
unset key
node scripts/ops-readiness.mjs
sha=$(git rev-parse HEAD)
run=$(gh run list -w verify-club.yml -b main --commit "$sha" -e push --json databaseId --jq '.[0].databaseId')
[[ $run =~ ^[0-9]+$ ]] || exit 1
gh run watch "$run" --exit-status
[[ $(head_sha) == "$sha" ]] || exit 1
gh workflow run "$W" --ref main
echo 'Deployment requested; verify the production run and login before announcing launch.'
