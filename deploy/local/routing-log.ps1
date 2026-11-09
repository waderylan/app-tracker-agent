# Routing log for the video (PRODUCT_SPEC 5.8, L58): one line per agent request, newest first.
# Columns: time (local clock, matching the recording), route (local / cloud / held), rule, model, success. No message text is logged.
# The window and order are fixed by the assignment: the last 30 minutes, newest first.
#
#   powershell deploy/local/routing-log.ps1
#
# One-time sign-in on the laptop: gcloud auth login
gcloud logging read 'resource.type="cloud_run_instance" AND jsonPayload.component="a3-router"' `
  --project=csci-599-hw3 --freshness=30m --order=desc `
  --format="table(timestamp.date('%H:%M:%S',tz=LOCAL),jsonPayload.route,jsonPayload.rule,jsonPayload.model,jsonPayload.ok)"
