#!/usr/bin/env python3
import aws_cdk as cdk

from procert_infrastructure.procert_infrastructure_stack import ProcertInfrastructureStack

app = cdk.App()
# Account and region come from the AWS CLI profile used to deploy.
ProcertInfrastructureStack(app, "ProcertInfrastructureStack")
app.synth()
