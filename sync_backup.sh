#!/bin/bash
~/unlock_backup.sh
rsync -avh ~/projects/ /mnt/d/projects_backup/
~/lock_backup.sh

