#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { EcsScalingStack } from '../lib/ecs-scaling-stack';

const app = new cdk.App();
new EcsScalingStack(app, 'EcsScalingStack', {
  env: { account: '123456789012', region: 'us-east-1' },
});