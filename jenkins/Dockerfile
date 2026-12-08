# Jenkins controller with the Docker CLI installed.
#
# Pipeline stages (test, build, deploy) shell out to `docker`, and the host
# daemon is reached through the socket mounted at /var/run/docker.sock. That
# socket is 660 root:root, so the jenkins user is added to the root group.
#
# Only the client is needed (docker-cli) — the daemon runs on the host.
FROM jenkins/jenkins:lts-jdk17

USER root

RUN apt-get update \
    && apt-get install -y --no-install-recommends docker-cli \
    && rm -rf /var/lib/apt/lists/* \
    && usermod -aG root jenkins \
    && docker --version

USER jenkins
