#!/bin/bash

touch logs/report-alerts.log
touch logs/weekly-report.log
touch logs/health-check.log
touch logs/logrotate.log

tail -f \
logs/report-alerts.log \
logs/weekly-report.log \
logs/health-check.log \
logs/logrotate.log
