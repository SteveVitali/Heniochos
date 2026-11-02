/* THROWAWAY S1r1 finite inherited-descriptor relay. No external library. */
#define _GNU_SOURCE
#include <arpa/inet.h>
#include <dirent.h>
#include <errno.h>
#include <poll.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/types.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>

static long ms(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec*1000+t.tv_nsec/1000000;}
static void refuse(const char *why){fprintf(stderr,"{\"type\":\"prerequisite_refusal\",\"reason\":\"%s\"}\n",why);exit(97);}
static int send_all(int fd,const char *b,int n,long end){
  while(n>0 && ms()<end){struct pollfd p={fd,POLLOUT,0};if(poll(&p,1,100)<=0)continue;
    int k=send(fd,b,n,MSG_NOSIGNAL|MSG_DONTWAIT);if(k<0&&(errno==EAGAIN||errno==EINTR))continue;
    if(k<=0)return -1;b+=k;n-=k;}return n? -1:0;
}
static int bridge(int a,int b){
  long end=ms()+2000;int total=0;char buf[4096];
  while(ms()<end){struct pollfd p[2]={{a,POLLIN,0},{b,POLLIN,0}};
    int rc=poll(p,2,100);if(rc<0&&errno!=EINTR)return -1;
    for(int i=0;i<2;i++)if(p[i].revents&(POLLIN|POLLHUP|POLLERR)){
      int n=recv(p[i].fd,buf,sizeof(buf),MSG_DONTWAIT);
      if(n<0&&(errno==EAGAIN||errno==EINTR))continue;
      if(n<=0)return 0;total+=n;if(total>65536)return -1;
      if(send_all(i?a:b,buf,n,end)<0)return -1;
    }
  }return -1;
}
int main(int argc,char **argv){
  if(argc<5||strcmp(argv[3],"--"))refuse("relay_arguments");
  int count=atoi(argv[1]),port=atoi(argv[2]);
  if(count<1||count>64||port!=19077)refuse("relay_bounds");
  for(int fd=3;fd<3+count;fd++){
    int type=0;socklen_t n=sizeof(type);struct sockaddr_storage peer;socklen_t pn=sizeof(peer);
    if(getsockopt(fd,SOL_SOCKET,SO_TYPE,&type,&n)||type!=SOCK_STREAM||getpeername(fd,(void*)&peer,&pn)||peer.ss_family!=AF_UNIX)refuse("relay_fd_type_or_liveness");
  }
  DIR *dir=opendir("/proc/self/fd");if(!dir)refuse("relay_fd_inventory");
  int own=dirfd(dir);struct dirent *entry;
  while((entry=readdir(dir))){int fd=atoi(entry->d_name);if(fd>2&&fd!=own&&fd>=3+count){closedir(dir);refuse("relay_extra_descriptor");}}
  closedir(dir);
  int listener=socket(AF_INET,SOCK_STREAM|SOCK_CLOEXEC,0);if(listener<0)refuse("relay_listener");
  int reuse=1;if(setsockopt(listener,SOL_SOCKET,SO_REUSEADDR,&reuse,sizeof(reuse)))refuse("relay_reuse");
  struct sockaddr_in address={.sin_family=AF_INET,.sin_port=htons(port)};address.sin_addr.s_addr=htonl(INADDR_LOOPBACK);
  if(bind(listener,(void*)&address,sizeof(address))||listen(listener,4))refuse("relay_bind");
  pid_t child=fork();if(child<0)refuse("relay_fork");
  if(child==0){
    /* No broker descriptor or listener reaches the workload. */
    for(int fd=3;fd<1024;fd++)close(fd);
    setenv("S1R1_RELAY_PORT","19077",1);execv(argv[4],argv+4);_exit(98);
  }
  int used=0,status=0,failures=0;long deadline=ms()+18000;
  while(ms()<deadline){
    if(waitpid(child,&status,WNOHANG)==child)break;
    struct pollfd p={listener,POLLIN,0};if(poll(&p,1,100)<=0)continue;
    int client=accept4(listener,NULL,NULL,SOCK_CLOEXEC);if(client<0)continue;
    if(used==count){close(client);failures++;continue;}
    int upstream=3+used++;if(bridge(client,upstream)<0)failures++;
    close(client);close(upstream);
  }
  if(waitpid(child,&status,WNOHANG)==0){kill(child,SIGKILL);waitpid(child,&status,0);failures++;}
  for(int fd=3+used;fd<3+count;fd++)close(fd);close(listener);
  fprintf(stderr,"{\"type\":\"relay_closed\",\"pool\":%d,\"used\":%d,\"bridgeFailures\":%d}\n",count,used,failures);
  return failures?96:WIFEXITED(status)?WEXITSTATUS(status):95;
}
