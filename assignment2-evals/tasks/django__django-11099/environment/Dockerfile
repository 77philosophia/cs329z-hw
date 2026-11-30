################################################################
#  _________     ______   _______  _        _______            #
#  \__   __/    (  ___ \ (  ____ \( (    /|(  ____ \|\     /|  #
#     ) (       | (   ) )| (    \/|  \  ( || (    \/| )   ( |  #
#     | | _____ | (__/ / | (__    |   \ | || |      | (___) |  #
#     | |(_____)|  __ (  |  __)   | (\ \) || |      |  ___  |  #
#     | |       | (  \ \ | (      | | \   || |      | (   ) |  #
#     | |       | )___) )| (____/\| )  \  || (____/\| )   ( |  #
#     )_(       |/ \___/ (_______/|/    )_)(_______/|/     \|  #
#                                                              #
################################################################

# This is a template Dockerfile for a task. You can use it as a starting point to create
# a new task.

# FROM ghcr.io/laude-institute/t-bench/ubuntu-24-04:latest
# FROM python:3.9-slim-bookworm
# FROM swebench/sweb.eval.x86_64.django_1776_django-11099:latest
# Local debug: the base image is tagged locally as
# swebench-django-11099-base:latest so buildkit never resolves it from a
# registry (all registry mirrors reject this image from here). Recreate it
# with: docker pull <mirror>/swebench/sweb.eval.x86_64.django_1776_django-11099:latest
#       docker tag <mirror>/swebench/... swebench-django-11099-base:latest
FROM swebench-django-11099-base:latest

# View the list of available base images here:
# https://github.com/laude-institute/t-bench/packages
# The t-bench base images are defined in this repo in ./docker/base-images/*/Dockerfile

# Alternatively, you can use a custom base image and add the boilerplate code yourself.
# The code below is an example that includes the t-bench boilerplate.
# ======================================================================================
# FROM python:3.11-slim

# RUN apt-get update && apt-get install -y tmux asciinema

WORKDIR /testbed
# ======================================================================================

# If you'd like to step into the container and run commands to help you develop the task
# you can use the following command:

# bash scripts_bash/launch-interactive-container.sh -t <YOUR_TASK_ID>

# RUN apt-get update && apt-get install -y git tmux asciinema
# Local debug for restricted network: apt via TUNA, preinstall Harbor's setup
# deps, and provide a python3.12 (via TUNA conda mirror) so `uv tool install
# --python 3.12` doesn't download one from github.com, which is unreachable.
RUN sed -i 's|archive.ubuntu.com|mirrors.tuna.tsinghua.edu.cn|g; s|security.ubuntu.com|mirrors.tuna.tsinghua.edu.cn|g' /etc/apt/sources.list \
 && apt-get update \
 && apt-get install -y --no-install-recommends curl build-essential git \
 && rm -rf /var/lib/apt/lists/*
RUN printf 'channels:\n  - defaults\nshow_channel_urls: true\ndefault_channels:\n  - https://mirrors.tuna.tsinghua.edu.cn/anaconda/pkgs/main\n  - https://mirrors.tuna.tsinghua.edu.cn/anaconda/pkgs/r\n' > /opt/miniconda3/.condarc \
 && /opt/miniconda3/bin/conda create -y -p /opt/py312 python=3.12 \
 && ln -s /opt/py312/bin/python3.12 /usr/local/bin/python3.12 \
 && /opt/miniconda3/bin/pip install --no-cache-dir -i https://pypi.tuna.tsinghua.edu.cn/simple uv
RUN mkdir -p /logs

# Route uv inside the container (agent setup AND the verifier's `uv run
# parser.py`) to the TUNA PyPI mirror; direct pypi.org is too slow here.
ENV UV_DEFAULT_INDEX=https://pypi.tuna.tsinghua.edu.cn/simple \
    UV_INDEX_URL=https://pypi.tuna.tsinghua.edu.cn/simple
