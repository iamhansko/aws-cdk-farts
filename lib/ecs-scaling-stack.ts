import {Duration, Stack, StackProps, RemovalPolicy, CfnResource} from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as elbv2 from 'aws-cdk-lib/aws-elasticloadbalancingv2';
import * as ec2 from 'aws-cdk-lib/aws-ec2'

export class EcsScalingStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const vpc = ec2.Vpc.fromVpcAttributes(this, 'ExistingVpc', {
      vpcId: 'vpc-0bab1e0bf06384302',
      availabilityZones: ['us-east-1a', 'us-east-1b'],
      privateSubnetIds: ['subnet-0819c7dbcff47f42e', 'subnet-0b16062cfd61082da']
    })

    const taskdef = new ecs.FargateTaskDefinition(this, 'ExistingTaskDef')
    const container = taskdef.addContainer('nginx', {
      image: ecs.ContainerImage.fromRegistry('nginx'),
      cpu: 100,
      memoryLimitMiB: 256,
      essential: true,
    });
    container.addPortMappings({
      containerPort: 80,
      protocol: ecs.Protocol.TCP,
    });

    const targetgroup = new elbv2.ApplicationTargetGroup(this, 'ExistingTargetGroup', {
      vpc: vpc,
      protocol: elbv2.ApplicationProtocol.HTTP,
      targetType: elbv2.TargetType.IP
    })
    targetgroup.registerListener(elbv2.ApplicationListener.fromApplicationListenerAttributes(this, 'ExistingListener', {
      listenerArn: 'arn:aws:elasticloadbalancing:us-east-1:905418055486:listener/app/ecs-svc-alb/b68187eb502c032c/35af161826c8a1cc',
      securityGroup: ec2.SecurityGroup.fromSecurityGroupId(this, 'ExistingSecurityGroup', 'sg-01dc73c8b0989bc9e')
    }));
    const tg = targetgroup.node.defaultChild as CfnResource;
    tg.applyRemovalPolicy(RemovalPolicy.RETAIN);

    const service = new ecs.FargateService(this, 'ExistingEcsService', {
      cluster: ecs.Cluster.fromClusterAttributes(this, 'ExistingCluster', {
        clusterArn: 'arn:aws:ecs:us-east-1:905418055486:cluster/hansko-cluster',
        clusterName: 'hansko-cluster',
        vpc: vpc
      }),
      taskDefinition: taskdef
    })
    service.attachToApplicationTargetGroup(targetgroup);

    const scaling = service.autoScaleTaskCount({
      minCapacity: 1,
      maxCapacity: 10
    });

    scaling.scaleOnRequestCount('RequestScaling', {
      requestsPerTarget: 10000,
      targetGroup: targetgroup,
      scaleInCooldown: Duration.seconds(60),
      scaleOutCooldown: Duration.seconds(60),
    });
  }
}